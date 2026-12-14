<?php
declare(strict_types=1);
require __DIR__.'/../src/bootstrap.php';
require __DIR__.'/../src/auth.php';
require __DIR__.'/../src/portal.php';
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
try {
    $type=$_SERVER['CONTENT_TYPE']??'';
    $multipart=str_starts_with($type,'multipart/form-data');
    requireThat($_SERVER['REQUEST_METHOD']==='POST' && ($_SERVER['HTTP_X_PORTAL']??'')==='1' &&
        ($multipart || str_starts_with($type,'application/json')),'Invalid request.',400);
    requireThat(($_SERVER['CONTENT_LENGTH']??0)<=($multipart?32*1024*1024:32768),'Request too large.',413);
    $in=$multipart?$_POST:json_decode(file_get_contents('php://input'),true);
    requireThat(!$multipart || !empty($in),'Upload exceeds the PHP server limit.',413);
    requireThat(is_array($in),'Invalid request.',400);
    $action=value($in,'action',30);
    ini_set('session.use_strict_mode','1');
    session_name('ark_campaign');
    session_set_cookie_params(['path'=>'/','secure'=>PORTAL_URL!=='' || !empty($_SERVER['HTTPS']),'httponly'=>true,'samesite'=>'Lax']);
    requireThat(session_start(),'Session storage is unavailable.',503);
    $db=database();
    if (in_array($action,['login','logout','activate','recover','reset'],true)) {
        $result=authentication($db,$action,$in);
    } elseif ($action==='load' && empty($_SESSION['uid'])) {
        $result=['signedIn'=>false];
    } else {
        $user=signedIn($db);
        if ($action==='download') sendUpload($db,$user,value($in,'id'));
        if ($action!=='load') {
            beginPortalWrite($db);
            try {
                $user=member($db,$_SESSION['email']);
                if ($action==='campaign' && empty($in['id'])) {
                    requireThat(isset($_FILES['spec']) && $_FILES['spec']['error']!==UPLOAD_ERR_NO_FILE,'Attach a specification document.',422);
                }
                changePortal($db,$user,$action,$in);
                $db->exec('COMMIT');
            } catch (Throwable $e) {
                $db->exec('ROLLBACK');
                throw $e;
            }
        }
        $result=loadPortal($db,member($db,$_SESSION['email']));
    }
    echo json_encode($result,JSON_THROW_ON_ERROR);
} catch (PortalError $e) {
    http_response_code($e->getCode());
    echo json_encode(['error'=>$e->getMessage()]);
} catch (Throwable $e) {
    error_log('Campaign portal error in '.basename($e->getFile()).' line '.$e->getLine());
    http_response_code(500);
    echo json_encode(['error'=>'The portal could not complete this request. Try again.']);
}
