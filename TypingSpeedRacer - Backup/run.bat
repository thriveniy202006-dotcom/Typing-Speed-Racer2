@echo off
cd /d "%~dp0"
if not exist bin mkdir bin
javac -d bin src\main\java\app\Main.java
if errorlevel 1 pause & exit /b 1
java -cp bin app.Main
pause
