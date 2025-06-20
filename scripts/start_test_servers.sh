#!/bin/bash
echo "."
echo "Run Testing Servers as Services..."
echo "."
# Save curent location
CWD=$(pwd)
# Make sure we're in the scripts folder
if [[ $(pwd) != *"scripts"* ]]; then
  cd scripts
fi
#
# Verify key variables are filled in in the root .env file - such as passwords
# change to root folder temporarily
cd ..
node ./scripts/test_env_vars.js .env 'IMAGE_REPO_USER;IMAGE_REPO_PSWD'
ret=$?
if [ $ret -ne 0 ]; then
  exit 1
fi
# Check of Oracle Instaclient exists. Download it, if missing.
MYCWD=$(pwd)
ORACLEDIR="$MYCWD/oracle_instaclient"
if [ ! -d "$ORACLEDIR" ]; then
	echo 'INSTALLING ORACLE INSTACLIENT'
  mkdir -p $ORACLEDIR
	#https://www.oracle.com/database/technologies/instant-client/linux-x86-64-downloads.html
	CLIENT_FILENAME=instantclient-basiclite-linux.x64-19.17.0.0.0dbru.zip
	rm -rf $CLIENT_FILENAME
	wget --no-check-certificate https://download.oracle.com/otn_software/linux/instantclient/1917000/$CLIENT_FILENAME
	unzip $CLIENT_FILENAME -d $ORACLEDIR
	rm -rf $CLIENT_FILENAME
  #
	CLIENT_FILENAME=instantclient-sqlplus-linux.x64-19.17.0.0.0dbru.zip
	rm -rf $CLIENT_FILENAME
	wget --no-check-certificate https://download.oracle.com/otn_software/linux/instantclient/1917000/$CLIENT_FILENAME
	unzip $CLIENT_FILENAME -d $ORACLEDIR
	rm -rf $CLIENT_FILENAME
fi
#
cd scripts
#
#
# Setup persistent folders if not already present
if [[ ! -d "../docker-data/db/postgres" ]]; then
  echo "."
  ./setup_db_folders.sh
  echo "."
fi
#
# Set env variables to be passed into the docker compose tool
set -o allexport
# unset Oracle libraries (if set) and use local versions
LD_LIBRARY_PATH=
ORACLE_HOME=
pullOption=${PULL_OPTION:-always}
#
# Set the test type
testType=${1,,}
if [[ -z "${testType}" ]]; then
  testType=dev
fi
# Set temporary env filename
svcEnvFile="$(pwd)/temp_env"
set > env_snapshot_before
. test_env
. ../.env
# # set Instaclient paths
LD_LIBRARY_PATH=$ORACLEDIR/instantclient_19_17
# ORACLE_HOME=${LD_LIBRARY_PATH}
# If running an integration test load vars, some will override dev variable settings
if [[ ${testType} == "integration" ]]; then
  . ../.env.integration_test
  pullOption=${PULL_OPTION:-never}
fi
set > env_snapshot_after
# Build stack env file for yaml script using the snapshots differences (additions only)
diff --changed-group-format='%>' --unchanged-group-format=''  env_snapshot_before  env_snapshot_after  > ${svcEnvFile}
. ${svcEnvFile}
set +o allexport
rm env_snapshot_before  env_snapshot_after
# Ensure the keycloak hosts name exist in /etc/hosts
# keycloak_hostname=$(node ./parse_url.js $KEYCLOAK_HOST_URL hostname)
# ./alterhost.sh addhost $keycloak_hostname $keycloak_hostname 127.0.0.1
#
# Create postgres db initialization script
# while we're in the scripts folder
rm -f ./init-postgres-database.sql
envsubst < ./init-postgres-database.sql.txt > ./init-postgres-database.sql
#
# Ensure the nginx proxy is configured properly
# (node -e \"if (! require('fs').existsSync('./proxy-config/nginx.dev.conf')){process.exit(1)} \" || envsubst '$PROJECT_APP_NAME $KEYCLOAK_REALM_CLIENT_ID $NUXT_WEBSERVER_1_PORT' <./proxy-config/nginx.dev.template.conf >./proxy-config/nginx.dev.conf)
#./create_keycloak_certs.sh $keycloak_hostname
#
# =================== run docker commands from the root folder ===========================
cd ..
#
echo " "
echo "================================================================================="
echo "  PLEASE BE PATIENT. THIS CAN TAKE A WHILE TO START REDIS (about 12 seconds)..."
echo "================================================================================="
# Start up test services
# set -x # echo on
# docker compose --file docker-compose.dev.yml --verbose up --remove-orphans --detach --wait --pull ${pullOption} --scale mt-eis-soms-wrapper-dev=3
docker compose --file docker-compose.dev.yml --verbose up --remove-orphans --detach --wait --pull ${pullOption}
# set +x # echo off
if [ $? == 0 ]; then
  echo "."
  echo "Testing Services started in background"
  echo "."
  sleep 2s
  echo docker container ls
  docker container ls
  # At the very end, when everthing is running, ensure Keycloak has been loaded
else
  # delay(3)
  # Stop test services
  docker compose --file ./docker-compose.dev.yml down
  echo "."
  echo "Failed to start Testing Services"
  echo "."
  # Remove temp var file
  rm ${svcEnvFile}
  exit 1
fi
#
# Return from whence we came
cd "$CWD"
