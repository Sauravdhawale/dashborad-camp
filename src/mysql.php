<?php
declare(strict_types=1);

function mysqlDatabase(array $options): PDO {
    $host=$options['host']??'localhost';
    $port=(int)($options['port']??3306);
    $name=$options['name'];
    $db=new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4",$options['user'],$options['password'],[
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES=>false,
        PDO::MYSQL_ATTR_FOUND_ROWS=>true
    ]);
    $db->exec("SET time_zone='+00:00'");
    try {
        if ($db->query('SELECT version FROM portal_schema WHERE version=1')->fetchColumn()) return $db;
    } catch (PDOException $error) {
        if ($error->getCode()!=='42S02') throw $error;
    }
    // All DDL is idempotent. The final statement marks the completed installation.
    $schema=file_get_contents(__DIR__.'/mysql.sql');
    foreach (preg_split('/;\s*(?:\n|$)/',trim($schema),-1,PREG_SPLIT_NO_EMPTY) as $sql) $db->exec($sql);
    return $db;
}
