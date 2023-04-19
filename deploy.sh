PROJECT_ROOT=/root/vnabatov.ru/
cd $PROJECT_ROOT
git pull
kill $(lsof -t -i:8080)
cd $PROJECT_ROOT/ui
npm run build
cd $PROJECT_ROOT/backend
npm start &
