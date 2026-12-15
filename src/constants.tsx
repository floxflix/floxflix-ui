import React from 'react';
import { Navigate } from 'react-router-dom';
import { TeamOutlined, HomeOutlined, PlayCircleOutlined, SettingOutlined, UserOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { Home } from './pages/admin/home';
import { CatalogCreate, CatalogList, CatalogView } from './pages/admin/catalog';
import { GenresList } from './pages/admin/genres';
import { CastList } from './pages/admin/cast';
import { UsersCreate, UsersEdit, UsersList } from './pages/admin/users';
import { FFmpegSettingsPage } from './pages/admin/settings';
import { PrivilegeScope } from './utils/privileges';
import { ViewersList } from './pages/admin/viewers';

export interface AppMenuItem {
    key: string;
    icon?: React.ReactNode;
    label: string;
    to: string;
    component?: React.ReactNode;
    requiredPrivilege?: PrivilegeScope | PrivilegeScope[];
    ischild?: 'true' | 'false';
    show?: 'true' | 'false';
    children?: AppMenuItem[];
}

export const menuItems: AppMenuItem[] = [
    {
        key: '/dashboard/home',
        icon: <HomeOutlined />,
        label: 'Home',
        to: '/dashboard/home',
        component: <Home />
    },
    {
        key: '/dashboard/catalog',
        icon: <PlayCircleOutlined />,
        label: 'Catalog',
        to: '/dashboard/catalog/:vtype',
        component: <CatalogList />,
        requiredPrivilege: 'catalog:read',
        children: [
            {
                key: '/dashboard/catalog/movies',
                label: 'Movies',
                to: '/dashboard/catalog/movies',
                requiredPrivilege: 'catalog:read',
                ischild: 'true',
                show: 'true'
            },
            {
                key: '/dashboard/catalog/tvshows',
                label: 'TV Shows',
                to: '/dashboard/catalog/tvshows',
                requiredPrivilege: 'catalog:read',
                ischild: 'true',
                show: 'true'
            },
            {
                key: '/dashboard/catalog/:vtype/view/:uuid',
                label: 'TV Shows',
                to: '/dashboard/catalog/:vtype/view/:uuid',
                component: <CatalogView />,
                requiredPrivilege: 'catalog:read',
                ischild: 'false',
                show: 'false'
            },
            {
                key: '/dashboard/catalog/:vtype/add',
                label: 'Add',
                to: '/dashboard/catalog/:vtype/add',
                component: <CatalogCreate />,
                requiredPrivilege: 'catalog:write',
                ischild: 'false',
                show: 'false'
            },
            {
                key: '/dashboard/catalog/:vtype/add/:uuid',
                label: 'Add',
                to: '/dashboard/catalog/:vtype/add/:uuid',
                component: <CatalogCreate />,
                requiredPrivilege: 'catalog:write',
                ischild: 'false',
                show: 'false'
            }
        ]
    },
    {
        key: '/dashboard/genres',
        icon: <VideoCameraOutlined />,
        label: 'Genres',
        to: '/dashboard/genres',
        component: <GenresList />,
        requiredPrivilege: 'genres:read',
    },
    {
        key: '/dashboard/cast',
        icon: <TeamOutlined />,
        label: 'Cast',
        to: '/dashboard/cast',
        component: <CastList />,
        requiredPrivilege: 'cast:read',
    },
    {
        key: '/dashboard/users',
        icon: <UserOutlined />,
        label: 'Users',
        to: '/dashboard/users',
        component: <UsersList />,
        requiredPrivilege: 'users:read',
        children: [
            {
                key: '/dashboard/users/add',
                label: 'Add',
                to: '/dashboard/users/add',
                component: <UsersCreate />,
                requiredPrivilege: 'users:write',
                ischild: 'false',
                show: 'false'
            },
            {
                key: '/dashboard/users/edit/:id',
                label: 'Edit',
                to: '/dashboard/users/edit/:id',
                component: <UsersEdit />,
                requiredPrivilege: 'users:update',
                ischild: 'false',
                show: 'false'
            },
            {
                key: '/dashboard/users/:id/viewers',
                label: 'Viewers',
                to: '/dashboard/users/:id/viewers',
                component: <ViewersList />,
                requiredPrivilege: 'viewer:read',
                ischild: 'false',
                show: 'false'
            }
        ]
    },
    {
        key: '/dashboard/settings',
        icon: <SettingOutlined />,
        label: 'Settings',
        to: '/dashboard/settings',
        component: <Navigate to="/dashboard/settings/ffmpeg" replace />,
        requiredPrivilege: ['settings:read', 'settings:manage'],
        children: [
            {
                key: '/dashboard/settings/ffmpeg',
                label: 'Transcoding (FFmpeg)',
                to: '/dashboard/settings/ffmpeg',
                component: <FFmpegSettingsPage />,
                requiredPrivilege: ['settings:read', 'settings:manage'],
                ischild: 'false',
                show: 'true'
            }
        ]
    }
];
