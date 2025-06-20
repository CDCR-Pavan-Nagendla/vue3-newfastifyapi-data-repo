#!/bin/bash
#
# Set the pull option
pullOption=${1,,}
if [[ -z "${pullOption}" ]]; then
  pullOption=always
fi
#
# Call the external script to stop the backend services
echo .
./scripts/stop_test_servers.sh
echo .
#
# Let the user know we're waiting a bit...
echo -e -n "\n\n\nSleep 5 seconds before checking if backend services have stopped: "
for i in {0..4}; do echo -n "." && sleep 1; done
echo
#
# Loop slowly for as much as 30 seconds to give the application cluster time to stop
serviceStopped=0
for ((i = 0 ; i <= 6 ; i++)); do
    statusResult=$(docker container ps 2>&1)
    if [[ "$statusResult" != *"mt-auth" ]]; then
        serviceStopped=1
        break
    else
        echo -n "backend service still shutting down - waiting another 10 seconds: "
        for _ in {0..4}; do echo -n "." && sleep 1; done
        echo
    fi
done
#
# Notify the user if we did not pass
if [[ $serviceStopped != 1 ]]; then
    echo "\n\nUnable to stop the backend services properly, manual review is required."
    exit 1
fi
#
# Restart the backend service
echo -e "\nReady to restart the backend services\n"
sleep 2
#
# Call the external script to start the backend service
echo .
export PULL_OPTION=${pullOption}
./scripts/start_test_servers.sh
echo .
