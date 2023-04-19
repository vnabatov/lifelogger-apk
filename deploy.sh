cd /root/vnabatov.ru/
git pull
kill $(lsof -t -i:8080)
cd /root/vnabatov.ru/backend
npm start &