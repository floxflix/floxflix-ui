import { useMemo } from "react";
import { ConfigProvider, theme } from "antd";
import { MainMenu } from "./components";
import type { MenuProps } from 'antd';
import { Link } from "react-router-dom";
import { AppMenuItem, menuItems } from "./constants";
import { useTheme } from "./components/theme/themeProvider";
import { lightTheme, darkTheme } from "./components/theme/themeConfig";
import { useAuth } from "./components/authentication/authProvider";
import { hasAnyPrivilege, hasPrivilege } from "./utils/privileges";

type MenuItem = Required<MenuProps>['items'][number];

const buildMenuItem = (item: AppMenuItem, privileges: string[]): MenuItem | null => {
	if (item.show === 'false') {
		return null;
	}

	if (item.requiredPrivilege) {
		const allowed = Array.isArray(item.requiredPrivilege)
			? hasAnyPrivilege(privileges, item.requiredPrivilege)
			: hasPrivilege(privileges, item.requiredPrivilege);
		if (!allowed) {
			return null;
		}
	}

	if (item.children) {
		const visibleChildren = item.children
			.filter((child) => child.show === 'true')
			.map((child) => buildMenuItem(child, privileges))
			.filter((child): child is MenuItem => child !== null);

		if (visibleChildren.length > 0) {
			return {
				key: item.key,
				icon: item.icon,
				label: item.label,
				children: visibleChildren,
			};
		}

		// If all children were hidden route-only items (show === 'false'), link to the parent itself
		const hadMenuChildren = item.children.some((child) => child.show === 'true');
		if (hadMenuChildren) {
			return null;
		}
	}

	return {
		key: item.key,
		icon: item.icon,
		label: item.to ? <Link to={item.to}>{item.label}</Link> : item.label,
	};
};

function App() {
	const { mode } = useTheme();
	const { privileges } = useAuth();
	const themeConfig = mode === 'dark' ? darkTheme : lightTheme;

	const items: MenuItem[] = useMemo(
		() =>
			menuItems
				.map((item) => buildMenuItem(item, privileges))
				.filter((item): item is MenuItem => item !== null),
		[privileges]
	);

	return (
		<ConfigProvider
			theme={{
				...themeConfig,
				algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
			}}
		>
			<MainMenu menuItems={items} />
		</ConfigProvider>
	);
}

export default App;
