#!/bin/bash
sudo apt-get -y install python3-pip
PATH=$PATH:~/.local/bin

pip3 install locust
locust -V