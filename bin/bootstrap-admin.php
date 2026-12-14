<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') exit;
require __DIR__.'/../src/bootstrap.php';
$email=emailValue(['email'=>$argv[1]??'']);
$db=database();
$db->exec('BEGIN IMMEDIATE');
if ($db->query('SELECT count(*) FROM members')->fetchColumn()) {
    fwrite(STDERR,"The portal already has members. Use Super Admin settings.\n");
    exit(1);
}
runSql($db,"INSERT INTO members (id,email,name,role) VALUES ('admin',?,'Super Admin','admin')",[$email]);
$db->exec('COMMIT');
echo "Super Admin access reserved. Activate the verified email on the sign-in page.\n";
