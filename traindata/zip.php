<?php
        function apache2log ($str) {
                file_put_contents('php://stderr', print_r($str, TRUE));
        }

        function my_shell_exec ($command) {
                $returnCode = null;
                ob_start();
                system($command, $returnCode);
                $output = ob_get_clean();
                if(file_exists('/etc/debug_query')) {
                        apache2log("COMMAND: =====>\n$command\n<=====\n");
                        if(!is_null($returnCode)) {
                                apache2log("RETURN-CODE: $returnCode\n");
                        } else {
                                apache2log("NO VALID RETURN-CODE!\n");
                        }

                        if($output) {
                                apache2log("OUTPUT =====>\n$output\n<=====\n");
                        } else {
                                apache2log("No output!\n");
                        }
                }

                return $returnCode;
        }

        function get_get ($name) {
                if(array_key_exists($name, $_GET)) {
                        return $_GET[$name];
                } else {
                        return NULL;
                }
        }

        function zip_project ($dataset) {
		$allowed_datasets = ['and', 'egg_shape', 'signs', 'xor'];
		if(is_string($dataset) && in_array($dataset, $allowed_datasets, true) && is_dir($dataset)) {
			$tmp_folder = "/tmp/";
			$tmp_file = mt_rand(1, 1000000000);
			$tmp_path = $tmp_folder.$tmp_file.'.zip';

			while (file_exists($tmp_path)) {
				$tmp_file = mt_rand(1, 1000000000);
				$tmp_path = $tmp_folder.$tmp_file.'.zip';
			}

			$folder = "$dataset";

			$command = "zip -r $tmp_path $folder";
			my_shell_exec($command);
			if (!is_file($tmp_path)) {
				die("Could not create the specified project archive!");
			}
			return $tmp_path;
		} else {
			die("Could not find the specified project!");
		}

                return null;
        }

	$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
	if ($method !== 'GET' && $method !== 'HEAD') {
		http_response_code(405);
		header('Content-Type: text/plain; charset=utf-8');
		die('Method Not Allowed');
	}

	$dataset = get_get('dataset');

	$file = zip_project($dataset);
	if($file) {
		header("Content-Type: application/zip");
		header("Content-Disposition: attachment; filename=$dataset.zip");
		header("Content-Length: ".filesize($file));

		if ($method !== 'HEAD') {
			readfile($file);
		}
		@unlink($file);
	}
?>
