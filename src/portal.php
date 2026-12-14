<?php
declare(strict_types=1);
function loadPortal(PDO $db,array $user): array {
    $isAdmin=$user['role']==='admin';
    $isClient=$user['role']==='client';
    $settings=$db->query('SELECT * FROM settings')->fetch();
    $access=json_decode($settings['access'],true,512,JSON_THROW_ON_ERROR);
    $billing=$isAdmin?BILLING:$access[$user['role']];
    $where=$isClient?' WHERE client=?':'';
    $args=$isClient?[$user['client']]:[];
    $campaigns=runSql($db,'SELECT id,name,client,channel,target,delivered,status,starts,ends,notes FROM campaigns'.$where.' ORDER BY rowid DESC',$args)->fetchAll();
    $docs=[];
    if ($billing) {
        $prefixes=[];
        if (in_array('orders',$billing,true)) $prefixes[]="d.id LIKE 'PO-%'";
        if (in_array('invoices',$billing,true)) $prefixes[]="d.id LIKE 'INV-%'";
        $docs=runSql($db,'SELECT d.id,d.campaign,d.qty,d.cents,d.issued,d.due,d.notes,d.status FROM documents d JOIN campaigns c ON c.id=d.campaign WHERE ('.implode(' OR ',$prefixes).')'.($isClient?' AND c.client=?':'').' ORDER BY d.rowid DESC',$args)->fetchAll();
    }
    $history=runSql($db,'SELECT d.campaign,d.date,sum(d.leads) leads FROM deliveries d JOIN campaigns c ON c.id=d.campaign WHERE d.date>=?'.($isClient?' AND c.client=?':'').' GROUP BY d.campaign,d.date',[date('Y-m-d',strtotime('-60 days')),...$args])->fetchAll();
    unset($user['auth_id']);
    return ['user'=>$user,'campaigns'=>$campaigns,'documents'=>$docs,'history'=>$history,
        'users'=>$isAdmin?$db->query('SELECT id,email,name,role,client,active FROM members ORDER BY rowid')->fetchAll():[],
        'period'=>$settings['period'],'access'=>$isAdmin?$access:[$user['role']=>$billing],'today'=>date('Y-m-d')];
}
function changePortal(PDO $db,array $user,string $action,array $in): void {
    $admin=$user['role']==='admin';
    $manager=$admin || in_array($user['role'],['success','manager'],true);
    $uid=$user['id'];
    if ($action==='campaign') {
        requireThat($manager);
        $start=dateValue($in,'starts');
        $end=dateValue($in,'ends');
        requireThat($end>=$start,'End date must follow the start date.',422);
        $client=value($in,'client',100);
        $client=runSql($db,'SELECT client FROM campaigns WHERE client=? COLLATE NOCASE LIMIT 1',[$client])->fetchColumn() ?: $client;
        runSql($db,'INSERT INTO campaigns(id,name,client,channel,target,starts,ends,notes,status,creator) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [recordId('CAM-'),value($in,'name'),$client,value($in,'channel',60),numberValue($in,'target',1,10000000),
            $start,$end,value($in,'notes',1000,true),enumValue($in,'status',STATUSES),$uid]);
    } elseif ($action==='progress') {
        requireThat($manager || $user['role']==='mis');
        $id=value($in,'id');
        $c=runSql($db,'SELECT * FROM campaigns WHERE id=?',[$id])->fetch();
        requireThat((bool)$c,'Campaign not found.',404);
        $added=numberValue($in,'added',0,$c['target']-$c['delivered']);
        $status=$manager && isset($in['status'])?enumValue($in,'status',STATUSES):$c['status'];
        runSql($db,'UPDATE campaigns SET status=?, delivered=delivered+? WHERE id=?',[$status,$added,$id]);
        if ($added) runSql($db,'INSERT INTO deliveries VALUES(?,?,?,?)',[$id,date('Y-m-d'),$added,$uid]);
    } elseif ($action==='document') {
        requireThat($admin);
        $invoice=enumValue($in,'kind',BILLING)==='invoices';
        $campaign=value($in,'campaign');
        requireThat((bool)runSql($db,'SELECT 1 FROM campaigns WHERE id=?',[$campaign])->fetchColumn(),'Select a campaign.',422);
        $due=dateValue($in,'due');
        requireThat($due>=date('Y-m-d'),'Choose today or a future due date.',422);
        $rate=value($in,'rate',12);
        requireThat((bool)preg_match('/^[0-9]{1,7}(\.[0-9]{1,2})?$/D',$rate) && (float)$rate>0 && (float)$rate<=1000000,'Enter a positive rate up to $1,000,000.',422);
        runSql($db,'INSERT INTO documents(id,campaign,qty,cents,issued,due,notes,status,creator) VALUES(?,?,?,?,?,?,?,?,?)',
            [recordId($invoice?'INV-':'PO-'),$campaign,numberValue($in,'qty',1,1000000),(int)round((float)$rate*100),date('Y-m-d'),$due,value($in,'notes',1000,true),$invoice?'Outstanding':'Issued',$uid]);
    } elseif ($action==='paid') {
        requireThat($admin);
        $result=runSql($db,"UPDATE documents SET status='Paid' WHERE id=? AND status='Outstanding' AND id LIKE 'INV-%'",[value($in,'id')]);
        requireThat($result->rowCount()===1,'Invoice is unavailable.',409);
    } elseif ($action==='member') {
        requireThat($admin);
        $role=enumValue($in,'role',ROLES);
        $active=numberValue($in,'active',0,1);
        $id=value($in,'id',80,true);
        $client=$role==='client'?value($in,'client',100):'';
        if ($role==='client') requireThat((bool)runSql($db,'SELECT 1 FROM campaigns WHERE client=?',[$client])->fetchColumn(),'Select an existing client.',422);
        $fields=[value($in,'name',80),$role,$client,$active];
        if ($id!=='') {
            requireThat(!in_array($id,['admin',$uid],true) || ($role==='admin' && $active===1),'This Super Admin must remain active.');
            $result=runSql($db,'UPDATE members SET name=?,role=?,client=?,active=? WHERE id=?',[...$fields,$id]);
            requireThat($result->rowCount()===1,'Member not found.',404);
        } else {
            $email=emailValue($in);
            requireThat(!runSql($db,'SELECT 1 FROM members WHERE email=?',[$email])->fetchColumn(),'Email already assigned.',409);
            runSql($db,'INSERT INTO members(name,role,client,active,email,id) VALUES(?,?,?,?,?,?)',[...$fields,$email,recordId()]);
        }
    } elseif ($action==='settings') {
        requireThat($admin);
        $access=[];
        foreach (array_slice(ROLES,1) as $role) {
            $access[$role]=array_values(array_filter(BILLING,fn($k)=>($in[$role.'-'.$k]??'')==='on'));
        }
        runSql($db,'UPDATE settings SET period=?,access=? WHERE id=1',[enumValue($in,'period',['7','30']),json_encode($access)]);
    } else throw new PortalError('Unknown action.',400);
}
