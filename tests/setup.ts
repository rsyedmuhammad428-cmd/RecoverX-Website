// Deterministic environment for every test.
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.RECOVERX_INSTALLER_URL = "https://downloads.example.com/RecoverX-Setup-9.9.9.exe";
process.env.RECOVERX_VERSION = "9.9.9";
process.env.IP_HASH_SALT = "test-salt-0123456789abcdef";
process.env.AUTH_SECRET = "test-auth-secret-0123456789abcdefghijklmnop";
process.env.ADMIN_EMAIL = "admin@example.com";
process.env.ADMIN_PASSWORD_HASH = "$2b$04$Hn3i.Grw3Xqpneh4leah5u7Mi2DISsIfANeSFylHJ9Vvcl4P0nvDm"; // "correct horse battery"
process.env.ADMIN_TIMEZONE = "Asia/Karachi";
