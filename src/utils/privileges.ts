export type PrivilegeModule = "catalog" | "viewer" | "genres" | "cast" | "users" | "queue" | "settings";

export type PrivilegeAction = "read" | "write" | "update" | "delete" | "manage";

export type ConcretePrivilegeScope =
    | "catalog:read"
    | "catalog:write"
    | "catalog:update"
    | "catalog:delete"
    | "viewer:read"
    | "viewer:write"
    | "viewer:update"
    | "viewer:delete"
    | "genres:read"
    | "genres:write"
    | "genres:update"
    | "genres:delete"
    | "cast:read"
    | "cast:write"
    | "cast:update"
    | "cast:delete"
    | "users:read"
    | "users:write"
    | "users:update"
    | "users:delete"
    | "users:manage"
    | "queue:read"
    | "queue:manage"
    | "settings:read"
    | "settings:manage";

export type PrivilegeScope = "*" | `${PrivilegeModule}:*` | ConcretePrivilegeScope;

export interface PrivilegeActionDefinition {
    action: PrivilegeAction;
    scope: ConcretePrivilegeScope;
    label: string;
}

export interface PrivilegeModuleDefinition {
    module: PrivilegeModule;
    label: string;
    description: string;
    wildcard: `${PrivilegeModule}:*`;
    actions: PrivilegeActionDefinition[];
}

export type RolePresetKey = "viewer" | "editor" | "admin";

export interface RolePreset {
    key: RolePresetKey;
    label: string;
    description: string;
    role: string;
    privileges: PrivilegeScope[];
}

export const ADMIN_WILDCARD: PrivilegeScope = "*";

export const DEFAULT_USER_PRIVILEGES: PrivilegeScope[] = ["catalog:read", "viewer:read", "viewer:write", "viewer:update", "viewer:delete"];

const ACTION_LABELS: Record<PrivilegeAction, string> = {
    read: "Read",
    write: "Write",
    update: "Update",
    delete: "Delete",
    manage: "Manage",
};

const makeModule = (
    module: PrivilegeModule,
    label: string,
    description: string,
    actions: PrivilegeAction[]
): PrivilegeModuleDefinition => ({
    module,
    label,
    description,
    wildcard: `${module}:*`,
    actions: actions.map((action) => ({
        action,
        scope: `${module}:${action}` as ConcretePrivilegeScope,
        label: ACTION_LABELS[action],
    })),
});

export const PRIVILEGE_MODULES: PrivilegeModuleDefinition[] = [
    makeModule("catalog", "Catalog", "Movies, TV shows, episodes, uploads", [
        "read",
        "write",
        "update",
        "delete",
    ]),
    makeModule("viewer", "Viewers", "Viewer profiles CRUD, PIN & playback preferences", [
        "read",
        "write",
        "update",
        "delete",
    ]),
    makeModule("genres", "Genres", "Genres CRUD", [
        "read",
        "write",
        "update",
        "delete",
    ]),
    makeModule("cast", "Cast", "Cast members CRUD", [
        "read",
        "write",
        "update",
        "delete",
    ]),
    makeModule("users", "Users", "Users CRUD, role/privilege edits", [
        "read",
        "write",
        "update",
        "delete",
        "manage",
    ]),
    makeModule("queue", "Queue", "Conversion queue info & cleanup", [
        "read",
        "manage",
    ]),
    makeModule("settings", "Settings", "FFmpeg transcoding & runtime settings", [
        "read",
        "manage",
    ]),
];

export const ALL_PRIVILEGE_SCOPES: ConcretePrivilegeScope[] = PRIVILEGE_MODULES.flatMap(
    (mod) => mod.actions.map((a) => a.scope)
);

/**
 * Privileges strictly scoped to the viewer-facing experience (watching catalog
 * content and managing one's own viewer profiles on the profile picker).
 * Any privilege beyond these grants access to the admin dashboard.
 */
const VIEWER_EXPERIENCE_SCOPES: readonly ConcretePrivilegeScope[] = [
    "catalog:read",
    "viewer:read",
    "viewer:write",
    "viewer:update",
    "viewer:delete",
];

export const DASHBOARD_PRIVILEGES: ConcretePrivilegeScope[] = ALL_PRIVILEGE_SCOPES.filter(
    (scope) => !VIEWER_EXPERIENCE_SCOPES.includes(scope)
);

export const ROLE_PRESETS: RolePreset[] = [
    {
        key: "viewer",
        label: "Viewer",
        description: "Watch catalog content and manage own viewer profiles",
        role: "viewer",
        privileges: [
            "catalog:read",
            "viewer:read",
            "viewer:write",
            "viewer:update",
            "viewer:delete",
        ],
    },
    {
        key: "editor",
        label: "Editor",
        description: "Manage catalog, viewer profiles, genres, cast, and view queue",
        role: "user",
        privileges: [
            "catalog:read",
            "catalog:write",
            "catalog:update",
            "viewer:read",
            "viewer:write",
            "viewer:update",
            "viewer:delete",
            "genres:read",
            "genres:write",
            "genres:update",
            "cast:read",
            "cast:write",
            "cast:update",
            "queue:read",
        ],
    },
    {
        key: "admin",
        label: "Admin",
        description: "Full access across all modules (*)",
        role: "admin",
        privileges: ["*"],
    },
];

const LEGACY_FLAT_MAP = new Map<string, readonly PrivilegeScope[]>([
    ["read", ["catalog:read", "viewer:read"]],
    ["write", ["catalog:write", "viewer:write", "genres:write", "cast:write"]],
    ["update", ["catalog:update", "viewer:update", "genres:update", "cast:update"]],
    ["delete", ["catalog:delete", "viewer:delete", "genres:delete", "cast:delete"]],
    ["manage", ["*"]],
]);

const MODULE_SCOPES_MAP = new Map<string, ConcretePrivilegeScope[]>(
    PRIVILEGE_MODULES.map((mod) => [mod.module, mod.actions.map((a) => a.scope)])
);

/**
 * Normalizes a privilege list, transparently mapping legacy flat values
 * (`read`, `write`, `update`, `delete`, `manage`) to scoped `module:action`
 * equivalents while preserving canonical scopes and wildcards (`*`, `module:*`).
 */
export const normalizePrivileges = (privileges?: readonly string[] | null): string[] => {
    if (!privileges || privileges.length === 0) {
        return [];
    }

    const result: string[] = [];
    const seen = new Set<string>();

    const add = (scope: string) => {
        if (!seen.has(scope)) {
            seen.add(scope);
            result.push(scope);
        }
    };

    for (const raw of privileges) {
        const value = raw?.trim();
        if (!value) continue;

        if (value === ADMIN_WILDCARD) {
            return [ADMIN_WILDCARD];
        }

        if (value.includes(":")) {
            add(value);
            continue;
        }

        const mapped = LEGACY_FLAT_MAP.get(value.toLowerCase());
        if (mapped) {
            if (mapped.includes(ADMIN_WILDCARD)) {
                return [ADMIN_WILDCARD];
            }
            for (const scope of mapped) {
                add(scope);
            }
        }
    }

    return result;
};

/**
 * Expands wildcards (`*` and `module:*`) into concrete `module:action` scopes.
 */
export const expandPrivileges = (privileges?: readonly string[] | null): ConcretePrivilegeScope[] => {
    const normalized = normalizePrivileges(privileges);
    if (normalized.includes(ADMIN_WILDCARD)) {
        return [...ALL_PRIVILEGE_SCOPES];
    }

    const expanded = new Set<ConcretePrivilegeScope>();
    for (const scope of normalized) {
        if (scope.endsWith(":*")) {
            const mod = scope.slice(0, -2);
            const modScopes = MODULE_SCOPES_MAP.get(mod);
            if (modScopes) {
                modScopes.forEach((s) => expanded.add(s));
            }
        } else if ((ALL_PRIVILEGE_SCOPES as readonly string[]).includes(scope)) {
            expanded.add(scope as ConcretePrivilegeScope);
        }
    }

    return ALL_PRIVILEGE_SCOPES.filter((s) => expanded.has(s));
};

/**
 * Checks whether `privileges` satisfies `requiredScope` via exact match,
 * module wildcard (`module:*`), or full wildcard (`*`).
 */
export const hasPrivilege = (
    privileges: readonly string[] | null | undefined,
    requiredScope?: PrivilegeScope | string
): boolean => {
    if (!requiredScope) {
        return true;
    }

    const normalized = normalizePrivileges(privileges);
    if (normalized.length === 0) {
        return false;
    }

    const [reqModule] = requiredScope.split(":");

    return normalized.some((p) => {
        if (p === ADMIN_WILDCARD) return true;
        if (p === requiredScope) return true;
        if (reqModule && p === `${reqModule}:*`) return true;
        return false;
    });
};

export const hasAnyPrivilege = (
    privileges: readonly string[] | null | undefined,
    scopes: readonly (PrivilegeScope | string)[]
): boolean => {
    return scopes.some((scope) => hasPrivilege(privileges, scope));
};

export const canAccessDashboard = (
    privileges: readonly string[] | null | undefined
): boolean => {
    return hasAnyPrivilege(privileges, DASHBOARD_PRIVILEGES);
};

export const matchRolePreset = (
    privileges?: readonly string[] | null
): RolePresetKey | "custom" => {
    const normalized = normalizePrivileges(privileges);
    if (normalized.includes(ADMIN_WILDCARD)) {
        return "admin";
    }

    const expanded = expandPrivileges(normalized);
    const expandedSet = new Set(expanded);

    for (const preset of ROLE_PRESETS) {
        if (preset.key === "admin") continue;
        const presetScopes = expandPrivileges(preset.privileges);
        if (
            presetScopes.length === expandedSet.size &&
            presetScopes.every((s) => expandedSet.has(s))
        ) {
            return preset.key;
        }
    }

    return "custom";
};
