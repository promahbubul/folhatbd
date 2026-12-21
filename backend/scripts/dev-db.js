// টেস্টের জন্য অস্থায়ী MySQL (Docker ছাড়া)। বন্ধ করলে সব ডেটা মুছে যায়।
import { createDB } from "mysql-memory-server";

const db = await createDB({ version: "8.4.x", port: 3307, dbName: "folhat_test", logLevel: "WARN" });
console.log(`DATABASE_URL="mysql://${db.username}@127.0.0.1:${db.port}/${db.dbName}"`);
setInterval(() => {}, 1 << 30);
