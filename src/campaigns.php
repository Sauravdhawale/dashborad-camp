<?php
declare(strict_types=1);

function billingFor(PDO $db,array $user): array {
    if ($user['role']==='admin') return BILLING;
    return json_decode($db->query('SELECT access FROM settings')->fetchColumn(),true,512,JSON_THROW_ON_ERROR)[$user['role']];
}
function getCampaign(PDO $db,string $id): array {
    $c=runSql($db,'SELECT * FROM campaigns WHERE id=?',[$id])->fetch();
    requireThat((bool)$c,'Campaign not found.',404);
    return $c;
}
function campaignRecords(PDO $db,array $user,array $billing): array {
    $client=$user['role']==='client';
    $sql='SELECT c.id,c.name,c.client,c.channel,c.target,c.delivered,c.status,c.starts,c.ends,c.notes,
        c.created_at,b.asset,b.qualification,b.pacing,
        (SELECT count(*) FROM deliveries d WHERE d.campaign=c.id) deliveryCount';
    if (!$client) $sql.=',m.email createdBy';
    if (in_array('orders',$billing,true)) $sql.=',b.po';
    if ($billing) $sql.=',b.cpl';
    $sql.=' FROM campaigns c LEFT JOIN briefs b ON b.campaign=c.id LEFT JOIN members m ON m.id=c.creator';
    $cs=runSql($db,$sql.($client?' WHERE c.client=?':'').' ORDER BY c.rowid DESC',$client?[$user['client']]:[])->fetchAll();
    $files=[];
    foreach (runSql($db,'SELECT u.campaign,u.kind,u.accepted,u.invalid,u.pending'.
        ($client?'':',u.id,u.filename,u.created_at,length(u.content) bytes').
        ' FROM uploads u JOIN campaigns c ON c.id=u.campaign'.($client?' WHERE c.client=?':'').' ORDER BY u.rowid DESC',
        $client?[$user['client']]:[]) as $f) {
        $files[$f['campaign']][]=$f;
    }
    foreach ($cs as &$c) {
        $items=$files[$c['id']]??[];
        $c['pending']=array_sum(array_column($items,'pending'));
        $c['invalid']=array_sum(array_column($items,'invalid'));
        if (!$client) $c['files']=$items;
    }
    return $cs;
}
function readUpload(string $field): array {
    $types=['spec'=>['doc','docx','pdf'],'tal'=>['csv','xls','xlsx'],'suppression'=>['csv','xls','xlsx'],'leads'=>['csv']];
    $f=$_FILES[$field]??null;
    requireThat($f && $f['error']===UPLOAD_ERR_OK && $f['size']>0 && $f['size']<=10*1024*1024 &&
        is_uploaded_file($f['tmp_name']),'Choose a nonempty '.$field.' file within the server upload limit (10 MB maximum).',422);
    $name=value($f,'name',220);
    $ext=strtolower(pathinfo($name,PATHINFO_EXTENSION));
    requireThat(!preg_match('/[[:cntrl:]]/',$name) && in_array($ext,$types[$field],true),'Unsupported file type.',422);
    $content=file_get_contents($f['tmp_name']);
    $valid=match($ext) {
        'pdf'=>str_starts_with($content,'%PDF-'),
        'docx','xlsx'=>str_starts_with($content,"PK\x03\x04") && str_contains($content,$ext==='docx'?'word/':'xl/'),
        'doc','xls'=>str_starts_with($content,"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"),
        'csv'=>!str_contains($content,"\0") && preg_match('//u',$content),
        default=>false
    };
    requireThat((bool)$valid,'File contents do not match the extension. Use UTF-8 for CSV files.',422);
    return [$name,$content];
}
function storeUpload(PDO $db,string $id,string $kind,string $uid): string {
    [$name,$content]=readUpload($kind);
    if ($kind!=='leads') runSql($db,'DELETE FROM uploads WHERE campaign=? AND kind=?',[$id,$kind]);
    $key=recordId('FILE-');
    $q=$db->prepare('INSERT INTO uploads(id,campaign,kind,filename,creator,content) VALUES(?,?,?,?,?,?)');
    foreach ([$key,$id,$kind,$name,$uid] as $i=>$v) $q->bindValue($i+1,$v);
    $q->bindValue(6,$content,PDO::PARAM_LOB);
    $q->execute();
    return $key;
}
function sendUpload(PDO $db,array $user,string $key): never {
    requireThat($user['role']!=='client');
    $row=runSql($db,'SELECT filename,content FROM uploads WHERE id=?',[$key])->fetch();
    requireThat((bool)$row,'File not found.',404);
    header('Content-Type: application/octet-stream');
    header("Content-Disposition: attachment; filename*=UTF-8''".rawurlencode($row['filename']));
    header("Content-Security-Policy: default-src 'none'; sandbox");
    echo $row['content'];
    exit;
}
function saveCampaign(PDO $db,array $user,array $in): void {
    $id=value($in,'id',80,true);
    $old=$id!==''?getCampaign($db,$id):null;
    $start=dateValue($in,'starts');
    $end=dateValue($in,'ends');
    requireThat($end>=$start,'End date must follow the start date.',422);
    $client=value($in,'client',100);
    if (!$old) {
        $org=runSql($db,"SELECT name,active FROM configuration WHERE kind='client' AND name=?",[$client])->fetch();
        requireThat(!$org || (bool)$org['active'],'This organisation is archived.',422);
        if ($org) $client=$org['name'];
        else runSql($db,"INSERT INTO configuration(kind,name) VALUES('client',?)",[$client]);
    }
    $target=numberValue($in,'target',1,10000000);
    $fields=[value($in,'name'),$client,value($in,'channel',60),$target,$start,$end,value($in,'notes',1000,true)];
    $access=billingFor($db,$user);
    $prior=runSql($db,'SELECT * FROM briefs WHERE campaign=?',[$id])->fetch();
    $po=$prior['po']??'';
    $rate=$prior['cpl']??0;
    if (in_array('orders',$access,true) && isset($in['po'])) {
        $po=value($in,'po',80,true);
        requireThat((bool)preg_match('~^[A-Za-z0-9_./# -]*$~D',$po),'Check the PO reference.',422);
    }
    if ($access && isset($in['cpl']) && $in['cpl']!=='') {
        $cpl=value($in,'cpl',12);
        requireThat((bool)preg_match('/^\d{1,7}(\.\d{1,2})?$/D',$cpl) && (float)$cpl>0,'Enter a positive CPL.',422);
        $rate=(int)round((float)$cpl*100);
    }
    $asset=value($in,'asset',2048,(bool)$old);
    requireThat(!$asset || (filter_var($asset,FILTER_VALIDATE_URL) && preg_match('~^https?://~i',$asset)),'Enter a valid HTTP or HTTPS asset link.',422);
    $qualification=value($in,'qualification',60,(bool)$old);
    $pacing=value($in,'pacing',60,(bool)$old);
    foreach (['channel'=>$fields[2],'qualification'=>$qualification,'pacing'=>$pacing] as $kind=>$option) {
        if ($old && $option===($old[$kind]??$prior[$kind]??'')) continue;
        requireThat((bool)runSql($db,'SELECT 1 FROM configuration WHERE kind=? AND name=? AND active=1',[$kind,$option])->fetchColumn(),
            'Choose an active '.$kind.' option.',422);
    }
    if ($old) {
        requireThat($old['client']===$client,'The organisation of an existing campaign cannot change.',422);
        requireThat($target>=$old['delivered']+waiting($db,$id),'Allocation must cover delivered and pending leads.',422);
        runSql($db,'UPDATE campaigns SET name=?,client=?,channel=?,target=?,starts=?,ends=?,notes=? WHERE id=?',[...$fields,$id]);
    } else {
        $id=recordId('CAM-');
        runSql($db,'INSERT INTO campaigns(id,name,client,channel,target,starts,ends,notes,status,creator) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [$id,...$fields,enumValue($in,'status',STATUSES),$user['id']]);
    }
    runSql($db,'REPLACE INTO briefs VALUES(?,?,?,?,?,?)',[$id,$po,$asset,$rate,$qualification,$pacing]);
    foreach (['spec','tal','suppression'] as $kind) {
        if (isset($_FILES[$kind]) && $_FILES[$kind]['error']!==UPLOAD_ERR_NO_FILE) storeUpload($db,$id,$kind,$user['id']);
    }
}
function waiting(PDO $db,string $id): int {
    return (int)runSql($db,'SELECT sum(pending) FROM uploads WHERE campaign=?',[$id])->fetchColumn();
}
function deliver(PDO $db,array $c,int $n,string $uid): void {
    requireThat($c['status']==='Live','Only in-progress campaigns can receive leads.',409);
    requireThat($c['delivered']+$n+waiting($db,$c['id'])<=$c['target'],'This batch exceeds the remaining allocation.',422);
    runSql($db,'UPDATE campaigns SET delivered=delivered+? WHERE id=?',[$n,$c['id']]);
    runSql($db,'INSERT INTO deliveries VALUES(?,?,?,?)',[$c['id'],date('Y-m-d'),$n,$uid]);
}
function importLeads(PDO $db,array $c,array $in,string $uid): void {
    $id=$c['id'];
    requireThat($c['status']==='Live','Only in-progress campaigns can receive leads.',409);
    $key=storeUpload($db,$id,'leads',$uid);
    $file=fopen($_FILES['leads']['tmp_name'],'rb');
    $read=fn()=>fgetcsv($file,0,',','"','');
    $header=$read();
    $header[0]=preg_replace('/^\xEF\xBB\xBF/','',$header[0]??'');
    $cols=array_keys(array_filter($header,fn($s)=>in_array(strtolower(trim((string)$s)),['email','email address','work email','email_address','business email'],true)));
    requireThat(count($cols)===1,'Include one Email column in the CSV header.',422);
    $insert=$db->prepare((isMysql($db)?'INSERT IGNORE':'INSERT OR IGNORE').' INTO lead_keys VALUES(?,?,?)');
    $accepted=$invalid=0;
    while (($row=$read())!==false) {
        if ($row===[null]) continue;
        requireThat($accepted+$invalid<50000,'Split the CSV into files of at most 50,000 leads.',422);
        $email=strtolower(trim($row[$cols[0]]??''));
        if (count($row)!==count($header) || !filter_var($email,FILTER_VALIDATE_EMAIL)) { $invalid++; continue; }
        $insert->execute([$id,hash('sha256',$email),$key]);
        if ($insert->rowCount()) $accepted++; else $invalid++;
    }
    fclose($file);
    requireThat($accepted>0,'No new valid leads. Check for missing, invalid or duplicate emails.',422);
    requireThat($c['delivered']+waiting($db,$id)+$accepted<=$c['target'],'This batch exceeds the remaining allocation.',422);
    $hold=($in['hold']??'')==='on';
    runSql($db,'UPDATE uploads SET accepted=?,pending=?,invalid=? WHERE id=?',[$hold?0:$accepted,$hold?$accepted:0,$invalid,$key]);
    if (!$hold) deliver($db,$c,$accepted,$uid);
}
function reviewBatch(PDO $db,array $c,array $in,string $uid): void {
    requireThat($c['status']==='Live','Resume the campaign before review.',409);
    $key=value($in,'batch');
    $n=(int)runSql($db,'SELECT pending FROM uploads WHERE id=? AND campaign=?',[$key,$c['id']])->fetchColumn();
    requireThat($n>0,'Batch unavailable or already reviewed.',409);
    $approve=enumValue($in,'decision',['approve','reject'])==='approve';
    runSql($db,'UPDATE uploads SET accepted=?,invalid=invalid+?,pending=0 WHERE id=?',[$approve?$n:0,$approve?0:$n,$key]);
    if ($approve) deliver($db,$c,$n,$uid);
    else runSql($db,'DELETE FROM lead_keys WHERE batch=?',[$key]);
}
