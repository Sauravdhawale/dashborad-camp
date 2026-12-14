<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Kolkata');
const AUTH_URL='https://wjhfzxyngphxjusmjwos.supabase.co/auth/v1';
// The publishable key is intentionally usable by clients. No service key is required.
const PUBLISHABLE_KEY='sb_publishable_vHnuqP588_j09OO0xRJUJw_3B9gP750';
const ROLES=['admin','client','mis','success','manager'];
const STATUSES=['Scheduled','Live','Paused','Completed'];
const BILLING=['invoices','orders'];
if (!defined('PORTAL_BUNDLED')) {
    $local=dirname(__DIR__).'/config.local.php';
    $config=is_file($local) ? require $local : [];
}
define('PORTAL_URL',rtrim(getenv('PORTAL_URL') ?: ($config['url'] ?? ''),'/'));
define('DB_PATH',getenv('PORTAL_DB') ?: dirname(__DIR__).'/var/campaign.sqlite');

class PortalError extends RuntimeException {}
function requireThat(bool $ok,string $message='Access denied.',int $code=403): void {
    if (!$ok) throw new PortalError($message,$code);
}
function value(array $data,string $key,int $max=120,bool $optional=false): string {
    $s=$data[$key] ?? '';
    requireThat(is_string($s) && ($optional || trim($s)!=='') && strlen($s)<=$max && !str_contains($s,"\0"),'Check the '.$key.' field.',422);
    return trim($s);
}
function enumValue(array $data,string $key,array $allowed): string {
    $s=value($data,$key);
    requireThat(in_array($s,$allowed,true),'Invalid '.$key.'.',422);
    return $s;
}
function numberValue(array $data,string $key,int $min,int $max): int {
    $n=filter_var($data[$key]??null,FILTER_VALIDATE_INT);
    requireThat($n!==false && $n>=$min && $n<=$max,'Invalid '.$key.'.',422);
    return $n;
}
function emailValue(array $data): string {
    $email=strtolower(value($data,'email',254));
    requireThat((bool)filter_var($email,FILTER_VALIDATE_EMAIL),'Enter a valid email address.',422);
    return $email;
}
function dateValue(array $data,string $key): string {
    $d=value($data,$key,10);
    $date=DateTimeImmutable::createFromFormat('!Y-m-d',$d);
    requireThat($date && $date->format('Y-m-d')===$d,'Check the date.',422);
    return $d;
}
require_once __DIR__.'/mysql.php';
function isMysql(PDO $db): bool {
    return $db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql';
}
function beginPortalWrite(PDO $db): void {
    if (!isMysql($db)) {
        $db->exec('BEGIN IMMEDIATE');
        return;
    }
    $db->beginTransaction();
    // Serialize allocation checks, reviews and permissions across concurrent writers.
    $db->query('SELECT id FROM settings WHERE id=1 FOR UPDATE')->fetchColumn();
}
function database(): PDO {
    global $config;
    if (defined('PORTAL_BUNDLED') || (isset($config['mysql']) && DB_PATH!==':memory:')) return mysqlDatabase($config['mysql']);
    umask(0077);
    if (!is_dir(dirname(DB_PATH))) mkdir(dirname(DB_PATH),0700,true);
    $db=new PDO('sqlite:'.DB_PATH,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    if (!$db->query('PRAGMA user_version')->fetchColumn()) $db->exec(file_get_contents(__DIR__.'/schema.sql'));
    foreach ([1=>'campaigns.sql',2=>'configuration.sql'] as $version=>$file) {
        if ((int)$db->query('PRAGMA user_version')->fetchColumn()!==$version) continue;
        $db->exec('BEGIN IMMEDIATE');
        try {
            if ((int)$db->query('PRAGMA user_version')->fetchColumn()===$version) {
                $db->exec(file_get_contents(__DIR__.'/'.$file));
            }
            $db->exec('COMMIT');
        } catch (Throwable $error) {
            $db->exec('ROLLBACK');
            throw $error;
        }
    }
    return $db;
}
function runSql(PDO $db,string $sql,array $params=[]): PDOStatement {
    $statement=$db->prepare($sql);
    $statement->execute($params);
    return $statement;
}
function recordId(string $prefix=''): string {return $prefix.strtoupper(bin2hex(random_bytes(8)));}
function member(PDO $db,string $email): array {
    $user=runSql($db,'SELECT * FROM members WHERE email=? AND active=1',[$email])->fetch();
    requireThat((bool)$user,'Your portal access is pending. Contact your Super Admin.');
    return $user;
}
