# Security Specification — FolhaPro (Firestore)

## 1. Data Invariants

1. **Identity & Ownership**: Every `/funcionarios/{funcionarioId}` document MUST belong to an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`), and `ownerId` MUST strictly equal `request.auth.uid` on creation and remain immutable on update.
2. **Path Hardening**: `funcionarioId` MUST match `^[a-zA-Z0-9_\\-]+$` and have length `<= 128`.
3. **Strict Shape & Type Enforcement**:
   - Required fields: `ownerId`, `tipo`, `nome`, `matricula`, `faltas`, `createdAt`, `updatedAt`.
   - `tipo` MUST be one of `'comum'`, `'comissao'`, `'producao'`.
   - `nome` MUST be a non-empty string (`1 <= nome.size() <= 120`).
   - `matricula` MUST be an integer in `[0, 9999999]`.
   - `faltas` MUST be an integer in `[0, 30]`.
   - For `tipo == 'comum'`: NO extra fields allowed (`keys().hasOnly(['ownerId', 'tipo', 'nome', 'matricula', 'faltas', 'createdAt', 'updatedAt'])`).
   - For `tipo == 'comissao'`: MUST include `valorVendas` (`number >= 0 && <= 1000000000`) and `percentual` (`number >= 0 && <= 1000`), and NO other extra fields.
   - For `tipo == 'producao'`: MUST include `quantidadeDePecas` (`int >= 0 && <= 2147483647`) and `valorPorPecas` (`number >= 0 && <= 1000000000`), and NO other extra fields.
4. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` MUST equal `request.time` on create; on update, `createdAt` and `ownerId` MUST stay equal to `existing()`, and `updatedAt == request.time`.
5. **Query Isolation**: `allow list` strictly enforces `resource.data.ownerId == request.auth.uid` and `isVerified()`, preventing cross-user scraping even if the client omits a `where('ownerId', '==', uid)` filter.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Write**: Create `/funcionarios/u1_1001` with `request.auth == null` -> **PERMISSION_DENIED**.
2. **Unverified Email Spoof**: Create with `request.auth.uid == "u1"` and `email_verified == false` -> **PERMISSION_DENIED**.
3. **Identity Spoofing (Owner Hijack)**: Authenticated as `"u1"`, create document with `ownerId: "u2"` -> **PERMISSION_DENIED**.
4. **Cross-User Read / List Scraping**: Authenticated as `"u1"`, `get` a document where `ownerId == "u2"`, or `list` `/funcionarios` without filtering `ownerId == "u1"` -> **PERMISSION_DENIED**.
5. **Path ID Poisoning**: Create `/funcionarios/bad$id!@#` or an ID > 128 chars -> **PERMISSION_DENIED**.
6. **Shadow / Ghost Field Injection**: Create valid `comum` document plus extra field `isAdmin: true` -> **PERMISSION_DENIED**.
7. **Variant Field Leakage**: Create `tipo: "comum"` with `valorVendas: 5000` -> **PERMISSION_DENIED**.
8. **Invalid Type / Missing Variant Fields**: Create `tipo: "comissao"` missing `percentual`, or `quantidadeDePecas: 12.5` (float instead of int) for `producao` -> **PERMISSION_DENIED**.
9. **Out-of-Bounds / Denial-of-Wallet String**: Create with `nome` of 5,000 chars, or `faltas: 31`, or `matricula: -1`, or `valorVendas: -100` -> **PERMISSION_DENIED**.
10. **Client-Forged Timestamp**: Create with `createdAt` set to a client-supplied past/future timestamp instead of `request.time` -> **PERMISSION_DENIED**.
11. **Immutable Field Tampering on Update**: Update an existing document attempting to alter `ownerId` or `createdAt` -> **PERMISSION_DENIED**.
12. **Cross-User Delete**: Authenticated as `"u1"`, attempt `delete` on document owned by `"u2"` -> **PERMISSION_DENIED**.
