const mysql = require('mysql2');

const connection = mysql.createConnection({
	  host: 'localhost',
	  user: 'lifelogger',
	  password: 'koelkavi5',
	  database: 'lifelogger',
	  // optional, specify 'mysql_native_password' if needed:
 authPlugins: {
   mysql_native_password: () => require('mysql2/lib/auth_plugins').mysql_native_password,
 },
       });
       connection.connect((err) => {
         if (err) {
             console.error('Error connecting to MySQL:', err);
                 return;
                   }
                     console.log('Connected to MySQL database.');
                    });
