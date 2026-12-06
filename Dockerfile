FROM eclipse-temurin:21-jdk-alpine
WORKDIR /app
COPY . .
RUN find . -name "*.java" -type f -exec javac {} +
CMD ["java", "-cp", ".", "app.Main"]
