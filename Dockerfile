FROM eclipse-temurin:21-jdk-alpine
WORKDIR /app
COPY . .
RUN find . -name "*.java" -type f > sources.txt && javac @sources.txt
CMD ["java", "-cp", ".", "app.Main"]
