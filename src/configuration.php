<?php
declare(strict_types=1);
const CONFIG_KINDS=['client','channel','qualification','pacing','guides','templates'];
function configRows(PDO $db,array $user): array {
    $where=match ($user['role']) {
        'admin'=>'',
        'manager','success'=>" WHERE active=1 AND kind<>'templates'",
        default=>" WHERE active=1 AND kind='guides'"
    };
    return $db->query('SELECT id,kind,name,body,active FROM configuration'.$where.' ORDER BY id')->fetchAll();
}
function updateConfig(PDO $db,array $in): void {
    $kind=enumValue($in,'kind',CONFIG_KINDS);
    $text=in_array($kind,['guides','templates'],true);
    $id=value($in,'id',20,true);
    requireThat($id==='' || ctype_digit($id),'Invalid setting ID.',422);
    $name=value($in,'name',$text?120:($kind==='client'?100:60));
    $body=$text?value($in,'body',6000):'';
    $active=numberValue($in,'active',0,1);
    requireThat(!runSql($db,'SELECT 1 FROM configuration WHERE kind=? AND name=? AND id<>?',[$kind,$name,(int)$id])->fetchColumn(),'This name is already in use.',409);
    if ($id==='') {
        runSql($db,'INSERT INTO configuration(kind,name,body,active) VALUES(?,?,?,?)',[$kind,$name,$body,$active]);
        return;
    }
    $old=runSql($db,'SELECT * FROM configuration WHERE id=? AND kind=?',[$id,$kind])->fetch();
    requireThat((bool)$old,'Setting not found.',404);
    if ($kind==='client' && $name!==$old['name']) {
        requireThat(!runSql($db,'SELECT 1 FROM campaigns WHERE client=? UNION ALL SELECT 1 FROM members WHERE client=? LIMIT 1',[$old['name'],$old['name']])->fetchColumn(),
            'An organisation linked to campaigns or users cannot be renamed. Archive it instead.',409);
    }
    if (!$active && in_array($kind,['channel','qualification','pacing'],true)) {
        requireThat((bool)runSql($db,'SELECT 1 FROM configuration WHERE kind=? AND id<>? AND active=1',[$kind,$id])->fetchColumn(),'Keep at least one active choice.',422);
    }
    runSql($db,'UPDATE configuration SET name=?,body=?,active=? WHERE id=?',[$name,$body,$active,$id]);
}
function logChange(PDO $db,array $user,string $action,array $in): void {
    $event=match ($action) {
        'campaign'=>empty($in['id'])?'Campaign created':'Campaign edited',
        'member'=>empty($in['id'])?'User added':'User updated',
        'progress'=>'Progress updated','document'=>'Document issued','paid'=>'Invoice paid',
        'upload'=>'Leads uploaded','review'=>'Batch reviewed','remove'=>'Campaign deleted',
        'settings'=>'Billing and reporting saved','config'=>'Configuration saved'
    };
    $detail=match ($action) {
        'member','campaign'=>$in['name'],
        'document'=>$in['campaign'],
        'config','settings'=>'',
        default=>$in['id']
    };
    if ($action==='config') $detail=$in['kind'].' · '.$in['name'].' · '.((int)$in['active']?'Active':'Archived');
    if (!is_string($detail)) $detail='';
    runSql($db,'INSERT INTO audit_log(actor,event,detail) VALUES(?,?,?)',[$user['email'],$event,$detail]);
}
