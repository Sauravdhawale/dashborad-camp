<?php
declare(strict_types=1);
putenv('PORTAL_DB=:memory:');
require __DIR__.'/../src/bootstrap.php';
require __DIR__.'/../src/portal.php';
require __DIR__.'/../src/auth.php';

function check(bool $ok,string $label): void {
    if (!$ok) throw new RuntimeException("Failed test: $label");
}
function refused(callable $fn,int $code=403): void {
    try { $fn(); } catch (PortalError $ex) {
        check($ex->getCode()===$code,$ex->getMessage());
        return;
    }
    throw new RuntimeException("Expected refusal $code");
}
$db=database();
$db->exec("INSERT INTO members(id,email,name,role) VALUES ('admin','admin@example.test','Super Admin','admin')");
$admin=member($db,'admin@example.test');
$today=date('Y-m-d');
$base=['asset'=>'https://example.test/','qualification'=>'Single Touch','pacing'=>'Evenly','target'=>20,'starts'=>$today,'ends'=>$today,'channel'=>'ABM','status'=>'Live'];
foreach (['manager'=>'One','success'=>'Two'] as $role=>$client) {
    changePortal($db,$admin,'member',['active'=>1,'name'=>$role,'email'=>$role.'@example.test','role'=>$role]);
    $user=member($db,$role.'@example.test');
    changePortal($db,$user,'campaign',$base+['name'=>'New campaign','client'=>$client]);
    refused(fn()=>changePortal($db,$user,'document',[]));
    refused(fn()=>changePortal($db,$user,'settings',[]));
}
foreach (['client','mis'] as $role) {
    changePortal($db,$admin,'member',['active'=>1,'name'=>$role,'email'=>$role.'@example.test','role'=>$role,'client'=>'One']);
}
$client=member($db,'client@example.test');
$mis=member($db,'mis@example.test');
foreach ([$client,$mis] as $user) {
    foreach (['member','paid','campaign','document','settings'] as $action) {
        refused(fn()=>changePortal($db,$user,$action,[]));
    }
}
foreach (loadPortal($db,$admin)['campaigns'] as $c) {
    foreach (BILLING as $kind) {
        changePortal($db,$admin,'document',['kind'=>$kind,'campaign'=>$c['id'],'due'=>$today,'qty'=>2,'rate'=>'32.43']);
    }
    $delta=['id'=>$c['id'],'added'=>7,'status'=>'Paused'];
    refused(fn()=>changePortal($db,$client,'progress',$delta));
    changePortal($db,$mis,'progress',$delta);
    refused(fn()=>changePortal($db,$admin,'progress',array_replace($delta,['added'=>14])),422);
}
$view=loadPortal($db,$client);
check(count($view['campaigns'])===1 && $view['campaigns'][0]['client']==='One','client scope');
check($view['campaigns'][0]['status']==='Live','MIS cannot change status');
check(count($view['history'])===1 && $view['history'][0]['leads']===7,'delivery isolation');
check(count($view['documents'])===2 && !$view['users'] && !isset($view['user']['auth_id']),'billing and users');
foreach ($view['documents'] as $doc) {
    check($doc['campaign']===$view['campaigns'][0]['id'] && $doc['cents']===3243,'rates and campaign mapping');
    $paid=fn()=>changePortal($db,$admin,'paid',['id'=>$doc['id']]);
    if ($doc['status']==='Outstanding') $paid();
    refused($paid,409);
}
check(loadPortal($db,$mis)['documents']===[],'default MIS access');
$campaign=$view['campaigns'][0]['id'];
$ref=['id'=>$campaign];
foreach (['review','upload','remove'] as $action) refused(fn()=>changePortal($db,$client,$action,$ref));
refused(fn()=>sendUpload($db,$client,'private'));
refused(fn()=>changePortal($db,$mis,'remove',$ref));
refused(fn()=>changePortal($db,$admin,'remove',$ref),409);
changePortal($db,$admin,'campaign',$ref+$base+['client'=>'One','name'=>'Edited','po'=>'LEAD-123','cpl'=>'19.50']);
runSql($db,"INSERT INTO uploads(id,campaign,kind,filename,content,pending,invalid) VALUES('batch',?,'leads','private.csv','test',5,1)",[$campaign]);
$review=$ref+['batch'=>'batch','decision'=>'approve'];
$limited=loadPortal($db,$client)['campaigns'][0];
check(!isset($limited['files'])&&!isset($limited['createdBy'])&&$limited['pending']===5,'client view excludes raw data');
check(!isset(loadPortal($db,$mis)['campaigns'][1]['po']),'restricted PO');
refused(fn()=>changePortal($db,$admin,'progress',$ref+['added'=>0,'status'=>'Completed']),409);
refused(fn()=>changePortal($db,$mis,'progress',$ref+['added'=>9]),422);
changePortal($db,$mis,'review',$review);
refused(fn()=>changePortal($db,$mis,'review',$review),409);
check(getCampaign($db,$campaign)['delivered']===12 && !waiting($db,$campaign),'review applied exactly once');
changePortal($db,$admin,'progress',$ref+['added'=>0,'status'=>'Paused']);
refused(fn()=>changePortal($db,$mis,'upload',$ref),409);
refused(fn()=>changePortal($db,$mis,'progress',$ref+['added'=>1]),409);
changePortal($db,$admin,'settings',['period'=>'30','client-invoices'=>'on']);
$limited=loadPortal($db,$client);
check(count($limited['documents'])===1 && str_starts_with($limited['documents'][0]['id'],'INV-') &&
    !isset($limited['campaigns'][0]['po']),'invoice-only client view');
changePortal($db,$admin,'settings',['period'=>'30','client-orders'=>'on']);
$limited=loadPortal($db,$client);
check(count($limited['documents'])===1 && str_starts_with($limited['documents'][0]['id'],'PO-') &&
    $limited['campaigns'][0]['po']==='LEAD-123' && $limited['campaigns'][0]['cpl']===1950,'PO-only client view');
changePortal($db,$admin,'settings',['period'=>'7','mis-orders'=>'on']);
check(count(loadPortal($db,$mis)['documents'])===2 && !loadPortal($db,$client)['documents'],'permissions');
check(count(loadPortal($db,$admin)['documents'])===4,'admin rights');
refused(fn()=>changePortal($db,$admin,'member',array_replace($admin,['active'=>0])));
refused(fn()=>beginLogin($db,['user'=>['email'=>$admin['email'],'id'=>'x'],'access_token'=>'fake']),401);
changePortal($db,$admin,'member',array_replace($client,['active'=>0]));
refused(fn()=>member($db,$client['email']));
$option=['kind'=>'channel','name'=>'Custom channel','active'=>1];
foreach (['mis','client','success','manager'] as $role) {
    $nonAdmin=$role==='client'?$client:member($db,$role.'@example.test');
    refused(fn()=>changePortal($db,$nonAdmin,'config',$option));
    $data=loadPortal($db,$nonAdmin);
    check(!$data['audit']&&!in_array('templates',array_column($data['config'],'kind'),true),'private settings');
}
changePortal($db,$admin,'config',$option);
refused(fn()=>changePortal($db,$admin,'config',$option),409);
$custom=$db->query("SELECT * FROM configuration WHERE name='Custom channel'")->fetch();
$custom['id']=(string)$custom['id'];
$custom['active']=0;
changePortal($db,$admin,'config',$custom);
check(!in_array('Custom channel',array_column(configRows($db,$mis),'name'),true),'archived option hidden');
check(loadPortal($db,$admin)['audit'][0]['event']==='Configuration saved','configuration audited');
echo "All five role and data isolation tests passed.\n";
