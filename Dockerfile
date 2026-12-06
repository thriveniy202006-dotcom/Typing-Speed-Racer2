FROM eclipse-temurin:21-jdk-alpine
WORKDIR /app
COPY . .
RUN mkdir -p bin && find . -name "*.java" -type f -print0 | xargs -0 javac -d bin
CMD ["java", "-cp", "bin", "app.Main"]
