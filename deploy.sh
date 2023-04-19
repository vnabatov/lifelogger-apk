PROJECT_ROOT=/root/vnabatov.ru/
echo "git pull"
cd $PROJECT_ROOT && git pull

# not enough memory so storing built artifacts in the repo
#echo "build ui"
#cd $PROJECT_ROOT/ui && npm run build 

echo "restart server"
cd $PROJECT_ROOT/backend && kill $(lsof -t -i:8080) && npm start &

