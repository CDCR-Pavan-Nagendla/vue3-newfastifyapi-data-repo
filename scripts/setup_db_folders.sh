#!/bin/bash
###########################################################################
# Description: Setup DB storage vols on Host VM for EIS-MT Stack Deployment
# This File: scripts/setup_db_folders.sh
###########################################################################
# Define colors to use
CYAN='\033[1;36m'
GREEN='\033[1;32m'
YELLOW='\033[1;33m'
RED='\033[1;31m'
NC='\033[0m' # No Color
#
# Make sure user has "sudo" access:
sudo -S <<< "vagrant"   -v
echo "."
#
# Check for optional param
bypassCreates=${1}
if [[ ! -z "${bypassCreates}" ]]; then
  echo "."
  echo -e "${GREEN}Bypassing create of mount root and subfolders${NC}"
  echo "."
fi
#
# Make sure we're in the root project folder
CWD=$(pwd)
if [[ $CWD == *"scripts" ]]; then
  cd ..
fi
echo "."
echo "Setting up MT persistent folders..."
echo "."
#
# Create root folder and subfolders if they don't already exist
persistentFolder=./docker-data
if [[ -z "${bypassCreates}" ]]; then
    #
    echo "Creating persistent folders in ${persistentFolder}"
    echo "."
    #
    # Create MT root folder
    sudo mkdir -p ${persistentFolder}
    if [ $? != 0 ]; then
        echo "."
        echo "Done with MT folder setup"
        exit 1
    fi
    sudo chmod -R 775 ${persistentFolder}
    cd ${persistentFolder}
      #
    # Create folders/sub-folders
    sudo mkdir -p bkup/mongodb
    sudo mkdir -p bkup/redis
    sudo mkdir -p cfg/logging/es
    sudo mkdir -p cfg/logging/fluentd
    sudo mkdir -p cfg/midtier
    sudo mkdir -p cfg/monitor
    sudo mkdir -p cfg/scheduler
    sudo mkdir -p content/web
    sudo mkdir -p log/es
    sudo mkdir -p log/fluentd
    sudo mkdir -p log/midtier/nginx
    sudo mkdir -p log/scheduler
    sudo mkdir -p db/es
    sudo mkdir -p db/mongodb
    sudo mkdir -p db/mssql
    sudo mkdir -p db/mysql
    sudo mkdir -p db/oracle
    sudo mkdir -p db/postgres
    sudo mkdir -p db/redis
    sudo mkdir -p db/nats
    sudo mkdir -p downloads/leads
    sudo mkdir -p downloads/pvdts/tmp
else
    cd ${persistentFolder}
fi
#
echo "Setting subfolder owners & permissions in ${persistentFolder}"
echo "."
#
# Set permissions
echo "Setting permissions on folders..."
sudo chmod -R 777 bkup/
sudo chmod -R 777 cfg/
sudo chmod -R 777 content/
sudo chmod -R 777 db/
sudo chmod -R 777 downloads/
sudo chmod -R 777 log/
#
echo "Please be patient, this may take several seconds..."
find . -type d -exec sudo chmod 777 {} \;
find . -type f -exec sudo chmod 664 {} \;
#
# Set owners
echo "Setting owners on folders..."
sudo chown -R root:root bkup/  2>/dev/null
sudo chown -R root:root cfg/  2>/dev/null
sudo chown -R root:root content/  2>/dev/null
sudo chown -R root:root db/  2>/dev/null
sudo chown -R root:root downloads/  2>/dev/null
sudo chown -R root:root log/  2>/dev/null
sudo chown -R 1000:root db/es  2>/dev/null
sudo chown -R 1000:root log/es  2>/dev/null
sudo chown -R 1001:1001 db/mongodb  2>/dev/null
sudo chown -R 1001:1001 db/mysql  2>/dev/null
sudo chown -R 1001:1001 db/postgres  2>/dev/null
sudo chown -R 1001:1001 db/redis  2>/dev/null
sudo chown -R 1001:1001 db/nats  2>/dev/null
#
# Go back to the root
cd ..
#
# Show what we created
echo "."
echo ls -al ${persistentFolder}
ls -al ${persistentFolder}
#
# Return from whence we came
cd $CWD
echo "."
echo "Done with MT persistent folder setup"
echo "."
