@echo off
chcp 65001 >nul
title La Voz - Sanchez Graneros
cd /d "%~dp0"
python -I herramientas\lavoz_manual.py %*
