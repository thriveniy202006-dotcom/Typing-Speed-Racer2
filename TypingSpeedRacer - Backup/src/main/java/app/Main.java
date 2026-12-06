package app;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Properties;

public class Main {

    static final Path DATA = Paths.get("data");
    static final Path RESULTS = DATA.resolve("results.csv");
    static final Path PROFILE = DATA.resolve("profile.txt");
    static final Path ROUNDS = DATA.resolve("rounds.properties");

    public static void main(String[] args) throws Exception {
        Files.createDirectories(DATA);

        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "10000"));
        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);

        server.createContext("/api/health", Main::handleHealth);
        server.createContext("/api/profile", Main::handleProfile);
        server.createContext("/api/history", Main::handleHistory);
        server.createContext("/api/results", Main::handleResults);
        server.createContext("/", Main::handleStatic);

        server.setExecutor(null);
        server.start();
        System.out.println("Typing Speed Racer is running at http://localhost:" + port);
    }

    static void send(HttpExchange x, int code, String type, String body) throws IOException {
        byte[] b = body.getBytes(StandardCharsets.UTF_8);
        x.getResponseHeaders().set("Content-Type", type + "; charset=utf-8");
        x.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        x.sendResponseHeaders(code, b.length);
        try (OutputStream o = x.getResponseBody()) {
            o.write(b);
        }
    }

    static String read(HttpExchange x) throws IOException {
        return new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    static Map<String, String> parse(String q) {
        Map<String, String> m = new HashMap<>();
        if (q != null) {
            for (String kv : q.split("&")) {
                String[] p = kv.split("=");
                if (p.length == 2) {
                    m.put(p[0], p[1]);
                }
            }
        }
        return m;
    }

    static String esc(String s) {
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
    }

    static String enc(String s) {
        return Base64.getEncoder().encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    static String dec(String s) {
        return new String(Base64.getDecoder().decode(s), StandardCharsets.UTF_8);
    }

    static synchronized void handleRound(HttpExchange x) throws IOException {
        String key = "d-" + LocalDate.now() + "-id";
        Properties props = new Properties();
        if (Files.exists(ROUNDS)) {
            try (FileInputStream in = new FileInputStream(ROUNDS.toFile())) {
                props.load(in);
            }
        }
        String text = props.getProperty(key);
        if (text == null) {
            String[] paragraphs = {
                "Practice with patience and focus each day. Careful typing builds confidence, improves accuracy, and feels rewarding.",
                "A thoughtful learner understands that strong skills grow through repetition, attention, and useful feedback."
            };
            String chosen = paragraphs[(int) (Math.random() * paragraphs.length)];
            String[] words = chosen.split("\\s+");
            int count = (int) (15 + Math.random() * 15);
            text = String.join(" ", Arrays.copyOfRange(words, 0, Math.min(count, words.length)));
            props.setProperty(key, text);
            try (OutputStream o = Files.newOutputStream(ROUNDS)) {
                props.store(o, "Shared local ranking rounds");
            }
        }
        send(x, 200, "application/json", "{\"round\":\"" + esc(key) + "\",\"text\":\"" + esc(text) + "\",\"duration\":15}");
    }

    static void handleStatic(HttpExchange x) throws IOException {
        String path = x.getRequestURI().getPath();
        if (path.equals("/")) {
            path = "/index.html";
        }
        Path root = Paths.get("src/main/resources/web").toAbsolutePath().normalize();
        Path file = root.resolve(path.substring(1)).toAbsolutePath().normalize();
        if (!file.startsWith(root) || !Files.exists(file) || Files.isDirectory(file)) {
            send(x, 404, "text/plain", "Not Found");
            return;
        }
        String fileName = file.getFileName().toString();
        String type = fileName.endsWith(".css") ? "text/css"
                : fileName.endsWith(".js") ? "application/javascript"
                : "text/html";
        byte[] bytes = Files.readAllBytes(file);
        x.getResponseHeaders().set("Content-Type", type + "; charset=utf-8");
        x.sendResponseHeaders(200, bytes.length);
        try (OutputStream o = x.getResponseBody()) {
            o.write(bytes);
        }
    }

    static void handleHealth(HttpExchange x) throws IOException {
        send(x, 200, "text/plain", "OK");
    }

    static void handleProfile(HttpExchange x) throws IOException {
        if ("POST".equals(x.getRequestMethod())) {
            Map<String, String> p = parse(x.getRequestURI().getQuery());
            String name = p.getOrDefault("name", "").trim();
            if (name.isEmpty()) {
                send(x, 400, "text/plain", "POST required");
                return;
            }
            Files.writeString(PROFILE, name, StandardCharsets.UTF_8);
            send(x, 200, "text/plain", "Set profile name: " + name);
        } else {
            String name = Files.exists(PROFILE) ? Files.readString(PROFILE, StandardCharsets.UTF_8) : "Anonymous";
            send(x, 200, "text/plain", name);
        }
    }

    static void handleHistory(HttpExchange x) throws IOException {
        String h = Files.exists(RESULTS) ? Files.readString(RESULTS, StandardCharsets.UTF_8) : "";
        send(x, 200, "text/csv", h);
    }

    static void handleResults(HttpExchange x) throws IOException {
        if ("POST".equals(x.getRequestMethod())) {
            Map<String, String> p = parse(read(x));
            String name = Files.exists(PROFILE) ? Files.readString(PROFILE, StandardCharsets.UTF_8) : "Anonymous";
            String line = String.format("%s,%s,%s,%s%n",
                    p.getOrDefault("type", "Practice"),
                    p.getOrDefault("wpm", "0"),
                    p.getOrDefault("duration", "15"),
                    name);
            Files.writeString(RESULTS, line, StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            send(x, 200, "text/plain", "Saved result");
        } else {
            send(x, 400, "text/plain", "POST required");
        }
    }
}
