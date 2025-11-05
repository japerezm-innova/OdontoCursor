#!/bin/bash
# Script para iniciar el servidor local
# Ejecutar: ./start-server.sh o bash start-server.sh

cd "$(dirname "$0")"
python3 server.py
