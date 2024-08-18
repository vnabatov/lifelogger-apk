#!/bin/bash
PROJECT_ROOT=/home/day9/vnabatov.ru/
echo "<git pull>"
cd $PROJECT_ROOT && git pull || echo "fail to pull"
echo "</git pull>"
# not enough memory so storing built artifacts in the repo
#echo "build ui"
#cd $PROJECT_ROOT/ui && npm run build 

echo "<restart server>"
cd $PROJECT_ROOT/backend && kill $(lsof -t -i:80) || echi "fail to kill"
echo "</restart server>"
npm start &
