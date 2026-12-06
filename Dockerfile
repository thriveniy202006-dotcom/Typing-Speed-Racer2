FROM eclipse-temurin:21-jdk-alpine
WORKDIR /app
COPY . .
RUN find . -name "*.java" > sources.txt && javac @sources.txt
CMD ["java", "-cp", ".", "app.Main"]
