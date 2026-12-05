import React, { useMemo } from "react";
import { Button, Checkbox, Space, Switch, Tag, theme, Tooltip, Typography } from "antd";
import type { CheckboxChangeEvent } from "antd/es/checkbox";
import {
    ADMIN_WILDCARD,
    ALL_PRIVILEGE_SCOPES,
    ConcretePrivilegeScope,
    expandPrivileges,
    matchRolePreset,
    normalizePrivileges,
    PRIVILEGE_MODULES,
    PrivilegeModuleDefinition,
    ROLE_PRESETS,
    RolePreset,
} from "../../../utils/privileges";

const { Text } = Typography;

export interface PrivilegesSelectorProps {
    value?: string[];
    onChange?: (privileges: string[]) => void;
    onApplyPreset?: (preset: RolePreset) => void;
    disabled?: boolean;
}

export const PrivilegesSelector: React.FC<PrivilegesSelectorProps> = ({
    value,
    onChange,
    onApplyPreset,
    disabled = false,
}) => {
    const { token } = theme.useToken();

    const normalized = useMemo(() => normalizePrivileges(value), [value]);
    const isWildcard = normalized.includes(ADMIN_WILDCARD);
    const expandedSet = useMemo(() => new Set(expandPrivileges(normalized)), [normalized]);
    const activePreset = useMemo(() => matchRolePreset(normalized), [normalized]);

    const emit = (next: string[]) => {
        onChange?.(next);
    };

    const handlePresetClick = (preset: RolePreset) => {
        if (disabled) return;
        emit([...preset.privileges]);
        onApplyPreset?.(preset);
    };

    const handleWildcardToggle = (checked: boolean) => {
        if (disabled) return;
        if (checked) {
            emit([ADMIN_WILDCARD]);
        } else {
            emit([...ALL_PRIVILEGE_SCOPES]);
        }
    };

    const handleModuleToggle = (mod: PrivilegeModuleDefinition, checked: boolean) => {
        if (disabled || isWildcard) return;
        const nextSet = new Set(expandedSet);
        for (const action of mod.actions) {
            if (checked) {
                nextSet.add(action.scope);
            } else {
                nextSet.delete(action.scope);
            }
        }
        emit(ALL_PRIVILEGE_SCOPES.filter((scope) => nextSet.has(scope)));
    };

    const handleActionToggle = (scope: ConcretePrivilegeScope, e: CheckboxChangeEvent) => {
        if (disabled || isWildcard) return;
        const nextSet = new Set(expandedSet);
        if (e.target.checked) {
            nextSet.add(scope);
        } else {
            nextSet.delete(scope);
        }
        emit(ALL_PRIVILEGE_SCOPES.filter((s) => nextSet.has(s)));
    };

    return (
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
            {/* Quick Role Presets */}
            <div>
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 8,
                    }}
                >
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        Quick presets
                    </Text>
                    {activePreset === "custom" && (
                        <Tag style={{ marginInlineEnd: 0 }}>Custom</Tag>
                    )}
                </div>
                <Space wrap size="small">
                    {ROLE_PRESETS.map((preset) => (
                        <Tooltip key={preset.key} title={preset.description}>
                            <Button
                                size="small"
                                type={activePreset === preset.key ? "primary" : "default"}
                                disabled={disabled}
                                onClick={() => handlePresetClick(preset)}
                            >
                                {preset.label}
                            </Button>
                        </Tooltip>
                    ))}
                </Space>
            </div>

            {/* Full Admin Wildcard toggle */}
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: token.borderRadius,
                    border: `1px solid ${token.colorBorderSecondary}`,
                    background: token.colorFillAlter,
                }}
            >
                <Space direction="vertical" size={0}>
                    <Space size={6}>
                        <Text strong>Full Access</Text>
                        <Tag color="purple" style={{ marginInlineEnd: 0 }}>
                            *
                        </Tag>
                    </Space>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        Grants every permission across all modules
                    </Text>
                </Space>
                <Switch
                    checked={isWildcard}
                    disabled={disabled}
                    onChange={handleWildcardToggle}
                />
            </div>

            {/* Grouped module:action checkboxes */}
            <Space direction="vertical" size="small" style={{ width: "100%" }}>
                {PRIVILEGE_MODULES.map((mod) => {
                    const modScopes = mod.actions.map((a) => a.scope);
                    const checkedCount = modScopes.filter((s) => expandedSet.has(s)).length;
                    const allChecked = isWildcard || checkedCount === modScopes.length;
                    const indeterminate = !isWildcard && checkedCount > 0 && checkedCount < modScopes.length;

                    return (
                        <div
                            key={mod.module}
                            style={{
                                padding: "10px 12px",
                                borderRadius: token.borderRadius,
                                border: `1px solid ${token.colorBorderSecondary}`,
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "baseline",
                                    justifyContent: "space-between",
                                    gap: 8,
                                    marginBottom: 8,
                                    flexWrap: "wrap",
                                }}
                            >
                                <Checkbox
                                    checked={allChecked}
                                    indeterminate={indeterminate}
                                    disabled={disabled || isWildcard}
                                    onChange={(e) => handleModuleToggle(mod, e.target.checked)}
                                >
                                    <Text strong>{mod.label}</Text>
                                </Checkbox>
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                    {mod.description}
                                </Text>
                            </div>
                            <Space wrap size={[12, 6]} style={{ paddingLeft: 24 }}>
                                {mod.actions.map((action) => (
                                    <Tooltip key={action.scope} title={action.scope}>
                                        <Checkbox
                                            checked={isWildcard || expandedSet.has(action.scope)}
                                            disabled={disabled || isWildcard}
                                            onChange={(e) => handleActionToggle(action.scope, e)}
                                        >
                                            {action.label}
                                        </Checkbox>
                                    </Tooltip>
                                ))}
                            </Space>
                        </div>
                    );
                })}
            </Space>
        </Space>
    );
};
