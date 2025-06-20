#!/bin/bash

if test $# -lt 2 ; then
echo "USAGE: alterhost <verb> <domain> <host> <ipaddr> "
echo 'EX: ./alterhost.sh addhost devbox.local devbox 127.0.0.1'
echo 'EX: ./alterhost.sh removehost devbox.local'
exit -1
fi


ETC_HOSTS=/etc/hosts
#ETC_HOSTS=./test_etc_hosts

# Backup the file
# [ ! -f $ETC_HOSTS.bak2 ] && cp -p $ETC_HOSTS $ETC_HOSTS.bak2

# remove specified host from /etc/hosts
function removehost() {
    if [[ "$1" ]]
    then
        DOMAIN=$1

        if [ -n "$(grep $DOMAIN $ETC_HOSTS)" ]
        then
            echo "$DOMAIN Found in your $ETC_HOSTS, Removing now...";
            sudo sed -i".bak" "/$DOMAIN/d" $ETC_HOSTS
        else
            echo "$DOMAIN was not found in your $ETC_HOSTS";
        fi
    else
        echo "Error: missing required parameters."
        echo "Usage: "
        echo "  removehost domain"
    fi
}

#add new ip host pair to /etc/hosts
function addhost() {
    if [[ "$1" ]]
    then
        DOMAIN=$1
        HOST="${2:-$1.local}"
        IP="${3:-127.0.0.1}"

        if [ -n "$(grep $DOMAIN $ETC_HOSTS)" ]
            then
                echo "$DOMAIN already exists:";
                echo $(grep $DOMAIN $ETC_HOSTS);
            else
                echo "Adding $DOMAIN to your $ETC_HOSTS";
                sudo sed -i".bak" "/$DOMAIN/d" $ETC_HOSTS
                printf "%s\t%s\t%s\n" "$IP" "$DOMAIN" "$HOST" | sudo tee -a $ETC_HOSTS > /dev/null;

                if [ -n "$(grep $DOMAIN $ETC_HOSTS)" ]
                    then
                        echo "$DOMAIN was added succesfully:";
                        # echo $(grep $DOMAIN $ETC_HOSTS);
                    else
                        echo "Failed to Add $DOMAIN, Try again!";
                fi
        fi
    else
        echo "Error: missing required parameters."
        echo "Usage: "
        echo "  addhost domain HOST [IP]"
        echo " example:  addhost devbox.local devbox 127.0.0.1"
    fi
}
# execute the script
$@