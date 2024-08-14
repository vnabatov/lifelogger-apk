const mysql = require('mysql2');

const connection = mysql.createConnection({
	  host: 'localhost',
	  user: 'lifelogger',
	  password: 'koelkavi5',
	  database: 'lifelogger',
	  // optional, specify 'mysql_native_password' if needed:
       });
       connection.connect((err) => {
         if (err) {
             console.error('Error connecting to MySQL:', err);
                 return;
                   }
                     console.log('Connected to MySQL database.');
                    });
