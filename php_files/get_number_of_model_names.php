<?php 
	include_once(__DIR__ . '/../functions.php');

	if(array_key_exists("name", $_GET) && is_string($_GET["name"]) && trim($_GET["name"]) != "") {
		$name = substr(trim($_GET["name"]), 0, 200);

		$nr = function_exists('get_number_model_names') ? get_number_model_names($name) : 0;

		if(is_null($nr)) {
			$nr = 0;
		}
	
		header('Content-type: application/json');
		print json_encode(array("number" => $nr));
	}
?>
