FROM eclipse-temurin:21-jdk-alpine
WORKDIR /app
COPY . .
RUN mkdir -p bin && find . -name "*.java" -type f > sources.txt && javac -d bin @sources.txt
CMD ["java", "-cp", "bin", "app.Main"]
