import { createInertiaApp } from '@inertiajs/vue3';
import { initializeTheme } from '@/composables/useAppearance';
import AppLayout from '@/layouts/AppLayout.vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import PublicLayout from '@/layouts/PublicLayout.vue';
import SettingsLayout from '@/layouts/settings/Layout.vue';
import { initializeFlashToast } from '@/lib/flashToast';

/*
 * 分頁標題的後綴（{頁面} - {這個值}）。
 *
 * 刻意寫死，不走 VITE_APP_NAME：VITE_* 是「建置時」就印進 bundle 的，
 * 而正式機的 image 不帶 .env（見 .dockerignore），於是同一份程式在本機和正式機
 * 會顯示不同的名字 —— 正式機原本就是這樣退回成 "Laravel" 的。
 * 校名不是逐環境設定，固定在這裡才不會再出現這種落差。
 */
const appName = '國立彰化師範大學學生會';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name.startsWith('Borrow/') || name.startsWith('Properties/'):
                return PublicLayout;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    withApp: (app) => {
        app.directive('focus', {
            mounted: (el: HTMLElement, shouldFocus) => {
                if (shouldFocus.value !== false) {
                    el.focus();
                }
            },
        });
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on page load...
initializeTheme();

// This will listen for flash toast data from the server...
initializeFlashToast();
