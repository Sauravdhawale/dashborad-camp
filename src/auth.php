<?php
declare(strict_types=1);

function authRequest(string $endpoint,?array $body=null,?string $token=null,string $method='POST'): array {
    $ch=curl_init(AUTH_URL.'/'.$endpoint);
    $headers=['apikey: '.PUBLISHABLE_KEY,'Content-Type: application/json'];
    if ($token!==null) {
        requireThat(!preg_match('/[\r\n]/',$token),'Invalid login.',401);
        $headers[]='Authorization: Bearer '.$token;
    }
    curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>30,CURLOPT_CONNECTTIMEOUT=>20,
        CURLOPT_HTTPHEADER=>$headers,CURLOPT_CUSTOMREQUEST=>$method,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS]);
    if ($body!==null) curl_setopt($ch,CURLOPT_POSTFIELDS,json_encode($body,JSON_THROW_ON_ERROR));
    $response=curl_exec($ch);
    $status=curl_getinfo($ch,CURLINFO_HTTP_CODE);
    requireThat($response!==false && $status<500,'The sign-in service is unavailable. Try again shortly.',503);
    requireThat($status!==429,'Too many requests. Please try again later.',429);
    requireThat($status>=200 && $status<300,'Sign-in failed. Check your email, password and email verification.',401);
    return json_decode($response,true) ?: [];
}
function forgetLogin(): void {
    $_SESSION=[];
    session_regenerate_id(true);
}
function beginLogin(PDO $db,array $session): array {
    $auth=$session['user']??[];
    requireThat(!empty($auth['email_confirmed_at']) && !empty($auth['id']) && !empty($session['access_token']),'Verify your email before signing in.',401);
    $user=member($db,$auth['email']);
    requireThat(!$user['auth_id'] || $user['auth_id']===$auth['id'],'This identity is not linked to your account.');
    runSql($db,'UPDATE members SET auth_id=? WHERE id=? AND auth_id IS NULL',[$auth['id'],$user['id']]);
    requireThat(member($db,$auth['email'])['auth_id']===$auth['id']);
    session_regenerate_id(true);
    $_SESSION=['email'=>$auth['email'],'uid'=>$auth['id'],'token'=>$session['access_token'],
        'refresh'=>$session['refresh_token'],'expires'=>time()+$session['expires_in'],'seen'=>time(),'started'=>time()];
    return $user;
}
function signedIn(PDO $db): array {
    if (empty($_SESSION['uid']) || time()-$_SESSION['seen']>3600 || time()-$_SESSION['started']>43200) {
        forgetLogin();
        throw new PortalError('Please sign in again.',401);
    }
    if ($_SESSION['expires']<time()+90) {
        $session=authRequest('token?grant_type=refresh_token',['refresh_token'=>$_SESSION['refresh']]);
        requireThat($session['user']['id']===$_SESSION['uid'] && $session['user']['email']===$_SESSION['email'],'Sign in again.',401);
        $started=$_SESSION['started'];
        beginLogin($db,$session);
        $_SESSION['started']=$started;
    }
    $user=member($db,$_SESSION['email']);
    requireThat($user['auth_id']===$_SESSION['uid'],'Sign in again.',401);
    $_SESSION['seen']=time();
    return $user;
}
function authentication(PDO $db,string $action,array $in): array {
    if ($action==='logout') {
        $token=$_SESSION['token']??null;
        forgetLogin();
        if ($token) try { authRequest('logout?scope=local',null,$token); } catch (PortalError) {}
        return [];
    }
    $password=$in['password']??'';
    requireThat(is_string($password) && strlen($password)<=1024,'Invalid password.',422);
    if ($action==='reset') {
        requireThat(strlen($password)>=10,'Use at least 10 characters.',422);
        $token=value($in,'token',8192);
        $identity=authRequest('user',null,$token,'GET');
        member($db,$identity['email']);
        authRequest('user',['password'=>$password],$token,'PUT');
        forgetLogin();
        return ['message'=>'Password updated. Sign in with your new password.'];
    }
    $email=emailValue($in);
    if ($action==='login') {
        $session=authRequest('token?grant_type=password',['email'=>$email,'password'=>$password]);
        beginLogin($db,$session);
        return ['signedIn'=>true];
    }
    requireThat(PORTAL_URL!=='' && str_starts_with(PORTAL_URL,'https://'),'Email links are not configured for this host.',503);
    $result=['message'=>'If you have portal access, check your inbox for the next step.'];
    if (!runSql($db,'SELECT 1 FROM members WHERE email=? AND active=1',[$email])->fetchColumn()) return $result;
    $suffix='?redirect_to='.rawurlencode(PORTAL_URL.'/');
    if ($action==='activate') {
        requireThat(strlen($password)>=10,'Use at least 10 characters.',422);
        authRequest('signup'.$suffix,['email'=>$email,'password'=>$password]);
    } else authRequest('recover'.$suffix,['email'=>$email]);
    return $result;
}
