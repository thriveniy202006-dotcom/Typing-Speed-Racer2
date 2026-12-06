FROM eclipse-temurin:21-jdk-alpine
COPY src /app/src
WORKDIR /app
RUN find src -name "*.java" > sources.txt && javac @sources.txt
CMD ["java", "-cp", "src", "app.Main"]
