package app;

import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.LocalDate;
import java.util.*;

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
    byte[] b=body.getBytes(StandardCharsets.UTF_8); x.getResponseHeaders().set("Content-Type",type+"; charset=utf-8");
    x.getResponseHeaders().set("Access-Control-Allow-Origin","*"); x.sendResponseHeaders(code,b.length); x.getResponseBody().write(b); x.close();
  }
  static String read(HttpExchange x) throws IOException { ByteArrayOutputStream out=new ByteArrayOutputStream(); byte[] buffer=new byte[4096]; int n; InputStream in=x.getRequestBody(); while((n=in.read(buffer))!=-1) out.write(buffer,0,n); return new String(out.toByteArray(), StandardCharsets.UTF_8); }
  static Map<String,String> params(String s) throws Exception { Map<String,String> m=new HashMap<>(); for(String p:s.split("&")){String[] a=p.split("=",2); if(a.length>0)m.put(URLDecoder.decode(a[0],"UTF-8"),a.length>1?URLDecoder.decode(a[1],"UTF-8"):"");} return m; }
  static String esc(String s){return s.replace("\\","\\\\").replace("\"","\\\"").replace("\n","\\n").replace("\r","");}
  static String enc(String s){return Base64.getEncoder().encodeToString(s.getBytes(StandardCharsets.UTF_8));}
  static String dec(String s){return new String(Base64.getDecoder().decode(s),StandardCharsets.UTF_8);}
  static synchronized void data(HttpExchange x) throws IOException {
    String name=Files.exists(PROFILE)?new String(Files.readAllBytes(PROFILE),StandardCharsets.UTF_8):"";
    StringBuilder out=new StringBuilder("{\"name\":\"").append(esc(name)).append("\",\"results\":[");
    if(Files.exists(RESULTS)){List<String> lines=Files.readAllLines(RESULTS,StandardCharsets.UTF_8); boolean first=true;
      for(String l:lines){try{String[] a=l.split(",",-1); if(a.length!=10)continue; if(!first)out.append(','); first=false;
        out.append("{\"name\":\"").append(esc(dec(a[0]))).append("\",\"type\":\"").append(esc(dec(a[1]))).append("\",\"duration\":").append(a[2]).append(",\"wpm\":").append(a[3]).append(",\"cpm\":").append(a[4]).append(",\"accuracy\":").append(a[5]).append(",\"mistakes\":").append(a[6]).append(",\"seconds\":").append(a[7]).append(",\"date\":\"").append(esc(dec(a[8]))).append("\",\"round\":\"").append(esc(dec(a[9]))).append("\"}");
      }catch(Exception ignored){}}
    }
    out.append("]}"); send(x,200,"application/json",out.toString());
  }
  static synchronized void profile(HttpExchange x) throws IOException {
    if(!"POST".equals(x.getRequestMethod())){send(x,405,"text/plain","POST required");return;}
    try{String n=params(read(x)).getOrDefault("name","").trim(); if(n.isEmpty()||n.length()>40){send(x,400,"text/plain","Enter a name (1–40 characters).");return;} Files.write(PROFILE,n.getBytes(StandardCharsets.UTF_8));send(x,200,"text/plain","Saved");}catch(Exception e){send(x,400,"text/plain","Invalid name");}
  }
  static synchronized void result(HttpExchange x) throws IOException {
    if(!"POST".equals(x.getRequestMethod())){send(x,405,"text/plain","POST required");return;}
    try{Map<String,String> p=params(read(x)); String name=Files.exists(PROFILE)?new String(Files.readAllBytes(PROFILE),StandardCharsets.UTF_8):"";
      if(name.trim().isEmpty()){send(x,400,"text/plain","Set your profile name first.");return;}
      String line=enc(name)+","+enc(p.getOrDefault("type","Practice"))+","+num(p,"duration")+","+num(p,"wpm")+","+num(p,"cpm")+","+num(p,"accuracy")+","+num(p,"mistakes")+","+num(p,"seconds")+","+enc(LocalDate.now().toString())+","+enc(p.getOrDefault("round",""))+"\n";
      Files.write(RESULTS,line.getBytes(StandardCharsets.UTF_8),StandardOpenOption.CREATE,StandardOpenOption.APPEND); send(x,200,"text/plain","Saved");
    }catch(Exception e){send(x,400,"text/plain","Could not save result");}
  }
  static String num(Map<String,String> p,String k){try{return Double.toString(Double.parseDouble(p.getOrDefault(k,"0")));}catch(Exception e){return "0";}}
  static synchronized void round(HttpExchange x) throws IOException {
    try {
      Map<String,String> q=params(x.getRequestURI().getRawQuery()==null?"":x.getRequestURI().getRawQuery());
      int d=Integer.parseInt(q.getOrDefault("duration","15"));
      if(d!=15&&d!=30&&d!=60&&d!=120)d=15;
      String key=LocalDate.now()+"-"+d;
      Properties props=new Properties();
      if(Files.exists(ROUNDS))try(InputStream in=Files.newInputStream(ROUNDS)){props.load(in);}
      String text=props.getProperty(key);
      if(text==null){
        String[] paragraphs={
          "Practice with patience and focus each day. Careful typing builds confidence, improves accuracy, and helps every learner make steady progress. Set a small goal, stay relaxed, and enjoy the process of learning a useful skill. A calm mind and regular effort can turn a difficult task into a comfortable habit. Keep your eyes on the text, use a gentle rhythm, and remember that every correct character is a step forward. Consistency matters more than speed at the beginning.",
          "A thoughtful learner understands that strong skills grow through repetition, attention, and useful feedback. When you practise typing, keep a steady rhythm and focus on accuracy before trying to move faster. Take short breaks when needed, sit comfortably, and allow your hands to move naturally across the keyboard. Over time, familiar words become easier to recognise and your confidence begins to improve. Small achievements can create lasting motivation when you make practice part of your daily routine."
        };
        String[] words=paragraphs[(int)(LocalDate.now().toEpochDay()%paragraphs.length)].split("\\s+");
        int count=d==15?6:(d==30?15:(d==60?27:65));
        text=String.join(" ",Arrays.copyOfRange(words,0,Math.min(count,words.length)));
        props.setProperty(key,text);
        try(OutputStream o=Files.newOutputStream(ROUNDS)){props.store(o,"Shared local ranking rounds");}
      }
      send(x,200,"application/json","{\"round\":\""+key+"\",\"text\":\""+esc(text)+"\",\"duration\":"+d+"}");
    } catch(Exception e) { send(x,400,"text/plain","Invalid duration"); }
  }
  static void staticFiles(HttpExchange x) throws IOException {
    String path=x.getRequestURI().getPath(); if(path.equals("/"))path="/index.html";
    Path root=Paths.get("src/main/resources/web").toAbsolutePath().normalize(); Path file=root.resolve(path.substring(1)).normalize();
    if(!file.startsWith(root)||!Files.exists(file)||Files.isDirectory(file)){send(x,404,"text/plain","Not found");return;}
    String n=file.getFileName().toString(); String type=n.endsWith(".css")?"text/css":n.endsWith(".js")?"application/javascript":"text/html";
    byte[] b=Files.readAllBytes(file); x.getResponseHeaders().set("Content-Type",type+"; charset=utf-8");x.sendResponseHeaders(200,b.length);x.getResponseBody().write(b);x.close();
  }
}
