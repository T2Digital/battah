

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { onAuthStateChanged } from "firebase/auth";
import { auth, setupMessageListener, requestNotificationPermission } from './lib/firebase';
import { Section, Role } from './types';
import useStore, { mapCatalogToProducts } from './lib/store';
import { useBarcodeScanner } from './hooks/useBarcodeScanner';
import { bootstrapBattahTenant, isEmbeddedStorePath, resolveTenantBrandId, TenantBrandConfig } from './lib/tenantBootstrap';
import { verifyTenantSession, fetchTenantErpState, getTenantSessionToken, hasPendingErpSync, getTenantApiBaseUrl } from './lib/tenantErpSync';
import {
    requestNativeWebNotificationPermission,
    playNewOrderChime,
    triggerNativeOrderNotification,
} from './lib/nativeOrderAlerts';
import { getActiveBranches } from './lib/appConfig';

import Storefront from './components/store/Storefront';
import { PlatformShowcaseDirectory } from './components/store/PlatformShowcaseDirectory';
import ToastContainer from './components/shared/ToastContainer';

// Lazy load admin shell, auth modal, and heavy report views so the public storefront stays fast
const Sidebar = React.lazy(() => import('./components/Sidebar'));
const Header = React.lazy(() => import('./components/Header'));
const LoginModal = React.lazy(() => import('./components/LoginModal'));
const AdminChatbot = React.lazy(() => import('./components/admin/AdminChatbot'));
const Reports = React.lazy(() => import('./components/reports/Reports'));
const InventoryReports = React.lazy(() => import('./components/reports/InventoryReports'));
const SalesReportView = React.lazy(() => import('./components/reports/SalesReportView'));
const EmployeesReportView = React.lazy(() => import('./components/reports/EmployeesReportView'));
const FinancialReportView = React.lazy(() => import('./components/reports/FinancialReportView'));
const SuppliersReportView = React.lazy(() => import('./components/reports/SuppliersReportView'));
const AccessDenied = React.lazy(() => import('./components/shared/AccessDenied'));

// Lazy load components for code splitting and better performance
const Dashboard = React.lazy(() => import('./components/dashboard/Dashboard'));
const SellerDashboard = React.lazy(() => import('./components/dashboard/SellerDashboard'));
const BranchManagerDashboard = React.lazy(() => import('./components/dashboard/BranchManagerDashboard'));
const AccountantDashboard = React.lazy(() => import('./components/dashboard/AccountantDashboard'));
const CashierDashboard = React.lazy(() => import('./components/dashboard/CashierDashboard'));
const Treasury = React.lazy(() => import('./components/treasury/Treasury'));
const DailySales = React.lazy(() => import('./components/sales/DailySales'));
const Inventory = React.lazy(() => import('./components/inventory/Inventory'));
const Purchasing = React.lazy(() => import('./components/purchasing/Purchasing'));
const Employees = React.lazy(() => import('./components/employees/Employees'));
const Advances = React.lazy(() => import('./components/advances/Advances'));
const Attendance = React.lazy(() => import('./components/attendance/Attendance'));
const Payroll = React.lazy(() => import('./components/payroll/Payroll'));
const Suppliers = React.lazy(() => import('./components/suppliers/Suppliers'));
const Expenses = React.lazy(() => import('./components/expenses/Expenses'));
const DailyReview = React.lazy(() => import('./components/daily-review/DailyReview'));
const Orders = React.lazy(() => import('./components/orders/Orders'));
const DropshippingHub = React.lazy(() => import('./components/dropshipping/DropshippingHub'));
const Customers = React.lazy(() => import('./components/customers/Customers'));
const Promotions = React.lazy(() => import('./components/promotions/Promotions'));
const Settings = React.lazy(() => import('./components/dashboard/Settings'));
const Notifications = React.lazy(() => import('./components/notifications/Notifications'));
const Users = React.lazy(() => import('./components/users/Users'));

type ViewMode = 'admin' | 'store';

const NotificationPrompt = () => {
    const [showPrompt, setShowPrompt] = useState(false);

    useEffect(() => {
        if ('Notification' in window && Notification.permission === 'default') {
            const hasSeenPrompt = localStorage.getItem('hasSeenNotificationPrompt');
            if (!hasSeenPrompt) {
                // Delay showing the prompt slightly so it's not too aggressive
                const timer = setTimeout(() => setShowPrompt(true), 3000);
                return () => clearTimeout(timer);
            }
        }
    }, []);

    const handleEnable = async () => {
        const perm = await requestNativeWebNotificationPermission();
        if (perm === 'granted') {
            playNewOrderChime();
            useStore.getState().addToast('تم تفعيل الإشعارات الفورية للطلبات بنجاح 🔔', 'success');
        }
        try {
            const token = await requestNotificationPermission();
            if (token) {
                await useStore.getState().saveDeviceToken(token);
            }
        } catch {}
        setShowPrompt(false);
        localStorage.setItem('hasSeenNotificationPrompt', 'true');
    };

    const handleDismiss = () => {
        setShowPrompt(false);
        localStorage.setItem('hasSeenNotificationPrompt', 'true');
    };

    if (!showPrompt || isEmbeddedStorePath()) return null;

    return (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-4 z-50 border border-gray-200 dark:border-gray-700 animate-fade-in flex flex-col gap-3">
            <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-full text-primary">
                    <i className="fas fa-bell text-xl"></i>
                </div>
                <div className="flex-1">
                    <h4 className="font-bold text-gray-800 dark:text-white">تفعيل الإشعارات</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">احصل على أحدث العروض وتنبيهات الطلبات فور حدوثها.</p>
                </div>
            </div>
            <div className="flex gap-2 justify-end mt-2">
                <button onClick={handleDismiss} className="px-4 py-2 text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition">
                    ليس الآن
                </button>
                <button onClick={handleEnable} className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-dark transition shadow-md">
                    تفعيل الإشعارات
                </button>
            </div>
        </div>
    );
};

const App: React.FC = () => {
    const { 
      currentUser, 
      isInitialized, 
      isLoading,
      appData,
      initPublicListeners,
      initAdminListeners,
      clearAdminListeners,
      clearCurrentUser,
      setCurrentUserByEmail,
      addAdvance,
      updateAdvance,
      deleteAdvance,
      setAttendance,
      addPayroll,
      updatePayroll,
      deletePayroll,
      addPayment,
      updatePayment,
      deletePayment,
      addExpense,
      updateExpense,
      deleteExpense,
      setDailyReviews,
    } = useStore();

    const [viewMode, setViewMode] = useState<ViewMode>(() => {
        if (typeof window !== 'undefined') {
            const sp = new URLSearchParams(window.location.search);
            const adminParam = sp.get('admin');
            const h = window.location.hash || '';
            if (
                adminParam === 'dropshipping' ||
                adminParam === '1' ||
                adminParam === 'true' ||
                sp.has('ssoToken') ||
                h === '#dashboard' ||
                h === '#admin'
            ) {
                return 'admin';
            }
        }
        return 'store';
    });
    const [activeSection, setActiveSection] = useState<Section>(() => {
        if (typeof window !== 'undefined') {
            const adminParam = new URLSearchParams(window.location.search).get('admin');
            if (adminParam === 'dropshipping') {
                return Section.Dropshipping;
            }
        }
        return Section.Dashboard;
    });
    const hadLoggedInRef = useRef(false);
    const [isSidebarOpen, setSidebarOpen] = useState(true);
    const [activeReport, setActiveReport] = useState<string | null>(null);
    const [accessDenied, setAccessDenied] = useState<{ reason: 'time' | 'ip', details?: string } | null>(null);
    const [tenantBrand, setTenantBrand] = useState<TenantBrandConfig | null>(null);

    useEffect(() => {
        bootstrapBattahTenant().then((b) => {
            if (b) {
                setTenantBrand(b);
                const mappedProducts = mapCatalogToProducts(b, b.appCustomization || null);
                useStore.setState((state) => {
                    const prev = (state.appData || {}) as any;
                    const existingProds = Array.isArray(prev.products) ? prev.products : [];
                    const prevSettings = prev.storefrontSettings || { featuredProductIds: [], newArrivalProductIds: [] };
                    return {
                        isLoading: false,
                        appData: {
                            ...prev,
                            products: mappedProducts.length > 0 ? mappedProducts : existingProds,
                            ...(b.appCustomization ? { appCustomization: { ...(prev.appCustomization || {}), ...b.appCustomization } } : {}),
                            storefrontSettings: {
                                ...prevSettings,
                                companyName: b.name || prevSettings.companyName,
                                slogan: b.slogan || prevSettings.slogan,
                                logoUrl: b.logoUrl || prevSettings.logoUrl,
                                contactPhone: b.phone || prevSettings.contactPhone,
                                whatsappPhone: b.whatsapp || b.phone || prevSettings.whatsappPhone,
                                primaryColor: b.primaryColor || prevSettings.primaryColor,
                            },
                        },
                    };
                });
            }
        });
    }, []);
    
    useEffect(() => {
        const checkPrintHash = async () => {
            const hash = window.location.hash || '';
            const match = hash.match(/^#print-invoice\/(.+)$/);
            if (!match) return;
            const targetId = decodeURIComponent(match[1]);
            const state = useStore.getState();
            let sale = (state.appData?.dailySales || []).find((s: any) => String(s.id) === targetId || String(s.invoiceNumber) === targetId);
            if (!sale) {
                const { resolveTenantBrandId } = await import('./lib/tenantBootstrap');
                const { fetchTenantErpState, getTenantSessionToken } = await import('./lib/tenantErpSync');
                const slug = resolveTenantBrandId();
                if (slug) {
                    const cloud = await fetchTenantErpState(slug, getTenantSessionToken(slug));
                    if (Array.isArray(cloud?.dailySales)) {
                        sale = cloud.dailySales.find((s: any) => String(s.id) === targetId || String(s.invoiceNumber) === targetId);
                    }
                }
            }
            if (sale) {
                const { triggerInvoicePrint } = await import('./lib/reportTemplates');
                triggerInvoicePrint(sale, useStore.getState().appData?.products || [], sale.isTaxable || false);
            }
        };
        checkPrintHash();
        window.addEventListener('hashchange', checkPrintHash);
        return () => window.removeEventListener('hashchange', checkPrintHash);
    }, []);

    useEffect(() => {
        (window as any).printInvoiceFromCardex = async (saleId: number) => {
            const state = useStore.getState();
            if(!state.appData) return;
            const sale = state.appData.dailySales.find(s => s.id === saleId);
            if(sale) {
                const { triggerInvoicePrint } = await import('./lib/reportTemplates');
                triggerInvoicePrint(sale, state.appData.products, sale.isTaxable || false);
            } else {
                alert('عذراً، لم يتم العثور على الفاتورة.');
            }
        };
        return () => {
             delete (window as any).printInvoiceFromCardex;
        };
    }, []);

    // Global barcode scanner handling
    useBarcodeScanner((barcode) => {
        let trimmedCode = barcode.trim();
        // Decode if it contains the URL hash part
        if (trimmedCode.includes('#scan/')) {
            trimmedCode = decodeURIComponent(trimmedCode.split('#scan/')[1]);
        }
        
        console.log("Global physical scanner detected:", trimmedCode);
        
        // Dispatch event that both store and admin screens listen to
        if (viewMode === 'store') {
            window.dispatchEvent(new CustomEvent('scan-store-product', { detail: trimmedCode }));
        } else {
            // For admin views, ensure we are on the DailySales section
            if (activeSection !== Section.DailySales) {
                setActiveSection(Section.DailySales);
                // Give it a tiny delay to mount before dispatching
                setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('scan-product', { detail: trimmedCode }));
                }, 100);
            } else {
                window.dispatchEvent(new CustomEvent('scan-product', { detail: trimmedCode }));
            }
        }
    });

    // Auto Daily Review Generator
    useEffect(() => {
        if (currentUser?.role === Role.Admin && appData) {
            const today = new Date();
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];

            const existingReview = appData.dailyReview?.find(r => r.date === yesterdayStr);
            
            if (!existingReview) {
                const yesterdaySales = appData.dailySales?.filter(s => s.date === yesterdayStr) || [];
                const salesCash = yesterdaySales.reduce((sum, s) => {
                    if (s.direction === 'مرتجع') return sum - (s.cashAmount || (s.paymentMethod === 'نقدى' ? s.totalAmount : 0));
                    return sum + (s.cashAmount || (s.paymentMethod === 'نقدى' ? s.totalAmount : 0));
                }, 0);
                const salesElectronic = yesterdaySales.reduce((sum, s) => {
                    if (s.direction === 'مرتجع') return sum - (s.electronicAmount || (s.paymentMethod === 'إلكترونى' ? s.totalAmount : 0));
                    return sum + (s.electronicAmount || (s.paymentMethod === 'إلكترونى' ? s.totalAmount : 0));
                }, 0);
                const totalSales = salesCash + salesElectronic;
                
                const yesterdayExpenses = appData.expenses?.filter(e => e.date.startsWith(yesterdayStr)).reduce((sum, e) => sum + e.amount, 0) || 0;
                
                const yesterdayOrders = appData.orders?.filter(o => o.date.startsWith(yesterdayStr)) || [];
                const onlineOrdersTotal = yesterdayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
                const onlineOrdersCount = yesterdayOrders.length;

                const drawerBalance = salesCash - yesterdayExpenses;

                const defaultReviewBranch = getActiveBranches((appData as any).appCustomization)[0]?.key || 'main';
                const autoReview = {
                    date: yesterdayStr,
                    branch: defaultReviewBranch,
                    salesCash,
                    salesElectronic,
                    totalSales,
                    drawerBalance,
                    expensesTotal: yesterdayExpenses,
                    onlineOrdersTotal,
                    onlineOrdersCount,
                    notes: `تم الإغلاق التلقائي لليوم. إجمالي المبيعات: ${totalSales}، المصروفات: ${yesterdayExpenses}، طلبات الأونلاين: ${onlineOrdersCount}`
                };

                const newId = Math.max(0, ...(appData.dailyReview?.map(r => r.id) || [])) + 1;
                setDailyReviews([...(appData.dailyReview || []), { ...autoReview, id: newId }]);
            }
        }
    }, [currentUser, appData?.dailyReview, appData?.dailySales, appData?.expenses, appData?.orders, setDailyReviews]);

    // This effect runs once to set up public data and auth listening
    useEffect(() => {
        initPublicListeners(); // Load only products and storefront settings for public view.

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user && user.email) {
                await setCurrentUserByEmail(user.email);
            } else {
                const brandSlug = resolveTenantBrandId();
                if (brandSlug) {
                    try {
                        const sp = new URLSearchParams(window.location.search);
                        const ssoToken = sp.get('ssoToken');
                        if (ssoToken) {
                            const ssoCheck = await verifyTenantSession(brandSlug, ssoToken);
                            if (ssoCheck.valid && ssoCheck.user) {
                                try {
                                    localStorage.setItem(`t2_tenant_session_${brandSlug}`, JSON.stringify({ token: ssoToken, user: ssoCheck.user }));
                                } catch {}
                                useStore.getState().setCurrentUser(ssoCheck.user);
                                setViewMode('admin');
                                sp.delete('ssoToken');
                                const nextSearch = sp.toString();
                                window.history.replaceState(null, '', `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash || ''}`);
                                return;
                            }
                        }
                        const rawSession = localStorage.getItem(`t2_tenant_session_${brandSlug}`);
                        if (rawSession) {
                            const parsed = JSON.parse(rawSession);
                            if (parsed?.token && parsed?.user) {
                                useStore.getState().setCurrentUser(parsed.user);
                                verifyTenantSession(brandSlug, parsed.token).then((result) => {
                                    if (result.unauthorized) {
                                        localStorage.removeItem(`t2_tenant_session_${brandSlug}`);
                                        clearCurrentUser();
                                        clearAdminListeners();
                                    }
                                }).catch(() => {});
                                return;
                            }
                        }
                    } catch {}
                }
                clearCurrentUser();
                clearAdminListeners();
            }
        });

        return () => unsubscribe();
    }, [initPublicListeners, setCurrentUserByEmail, clearCurrentUser, clearAdminListeners]);

    // Reset activeSection when user changes to avoid showing previous user's last screen
    useEffect(() => {
        const adminParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('admin') : null;
        if (adminParam === 'dropshipping' && currentUser) {
            setActiveSection(Section.Dropshipping);
        } else if (!adminParam) {
            setActiveSection(Section.Dashboard);
        }
        setActiveReport(null);
    }, [currentUser?.id]);

    // Auto-attempt verified Master Admin SSO when opening ?admin=...
    useEffect(() => {
        if (viewMode !== 'admin' || currentUser) return;
        const brandSlug = resolveTenantBrandId();
        if (!brandSlug) return;
        let cancelled = false;
        const attemptMasterSso = async () => {
            try {
                const masterToken = localStorage.getItem('t2os_admin_token');
                if (!masterToken) return;
                const headers: Record<string, string> = {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${masterToken}`,
                };
                const res = await fetch(`${getTenantApiBaseUrl()}/api/tenant-auth?action=sso-master`, {
                    method: 'POST',
                    credentials: 'include',
                    headers,
                    body: JSON.stringify({ action: 'sso-master', brandSlug }),
                });
                const data = await res.json().catch(() => ({}));
                if (!cancelled && res.ok && data?.ok && data?.token && data?.user) {
                    try {
                        localStorage.setItem(`t2_tenant_session_${brandSlug}`, JSON.stringify({ token: data.token, user: data.user }));
                    } catch {}
                    useStore.getState().setCurrentUser(data.user);
                }
            } catch {}
        };
        void attemptMasterSso();
        return () => {
            cancelled = true;
        };
    }, [viewMode, currentUser]);

    // This effect syncs the admin data based on the currentUser state.
    useEffect(() => {
        if (currentUser) {
            hadLoggedInRef.current = true;
            const checkRestrictions = async () => {
                const settings = appData?.settings;
                if (settings && currentUser.role !== Role.Admin) {
                    // Time Check
                    if (settings.enableTimeRestriction) {
                        const now = new Date();
                        const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
                        if (currentTime < settings.workStartTime || currentTime > settings.workEndTime) {
                            setAccessDenied({ reason: 'time', details: `ساعات العمل: ${settings.workStartTime} - ${settings.workEndTime}` });
                            return;
                        }
                    }
    
                    // IP Check
                    if (settings.enableIPRestriction && settings.allowedIP) {
                        try {
                            const response = await fetch('https://api.ipify.org?format=json');
                            const data = await response.json();
                            if (data.ip !== settings.allowedIP) {
                                setAccessDenied({ reason: 'ip', details: `عنوان IP الخاص بك: ${data.ip}` });
                                return;
                            }
                        } catch (error) {
                            console.error("IP Check failed", error);
                            // In case of failure, we might want to allow or deny based on policy. 
                            // For now, let's assume we allow if we can't check, or maybe show a warning.
                            // But strictly, if restriction is enabled, we should probably deny or retry.
                            // Let's just log it for now.
                        }
                    }
                }
                // User is logged in and passed checks, fetch all admin-specific data.
                setAccessDenied(null);
                initAdminListeners();
            };
            checkRestrictions();
        } else {
            clearAdminListeners();
            hadLoggedInRef.current = false;
            setAccessDenied(null);
        }
    }, [currentUser, initAdminListeners, clearAdminListeners, appData?.settings]);


    useEffect(() => {
        const handleHashChange = () => {
            let fullHash = window.location.hash.replace('#', '');
            const [hash, query] = fullHash.split('?');
            console.log('Hash changed to:', hash);

            // Handle Smart Scanning
            if (hash.startsWith('scan/')) {
                const sku = decodeURIComponent(hash.split('/')[1]);
                useStore.getState().setPendingScan(sku);
                
                // Keep the hash without triggering another immediate handleHashChange if not needed
                window.history.replaceState(null, '', window.location.pathname);
                
                if (useStore.getState().currentUser) {
                    setViewMode('admin');
                    setActiveSection(Section.DailySales);
                } else {
                    setViewMode('store');
                    setActiveSection(Section.Dashboard);
                }
                return;
            }

            if (Object.values(Section).includes(hash as Section)) {
                setActiveSection(hash as Section);
            } else {
                const adminParam = new URLSearchParams(window.location.search).get('admin');
                if (adminParam === 'dropshipping') {
                    setActiveSection(Section.Dropshipping);
                } else {
                    setActiveSection(Section.Dashboard);
                }
            }
        };

        const handleMessage = (event: MessageEvent) => {
            if (event.data && event.data.type === 'OPEN_INVOICE' && event.data.saleId) {
                window.location.hash = 'sales?view=' + event.data.saleId;
            }
        };

        window.addEventListener('hashchange', handleHashChange);
        window.addEventListener('message', handleMessage);
        handleHashChange();

        return () => {
            window.removeEventListener('hashchange', handleHashChange);
            window.removeEventListener('message', handleMessage);
        };
    }, []);

    const updateActiveSection = (section: Section) => {
        setActiveReport(null); // Reset active report when changing main section
        window.location.hash = section;
    };

    const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);
    
    const hasPermission = (permission: Section): boolean => {
        if (currentUser?.role === Role.Admin) return true;
        return currentUser?.permissions.includes(permission) || false;
    };
    
    useEffect(() => {
        const handleNavigation = (e: CustomEvent<Section>) => {
            setActiveSection(e.detail);
        };
        window.addEventListener('navigate-to-section', handleNavigation as EventListener);
        return () => window.removeEventListener('navigate-to-section', handleNavigation as EventListener);
    }, []);

    // Foreground Push Notification Listener
    useEffect(() => {
        const unsubscribe = setupMessageListener((payload: any) => {
            if (payload?.notification) {
                // Show in-app toast
                useStore.getState().addToast(
                    `${payload.notification.title}: ${payload.notification.body}`, 
                    'info'
                );

                // Show system notification (in phone's notification bar)
                if (Notification.permission === 'granted') {
                    navigator.serviceWorker.ready.then((registration) => {
                        registration.showNotification(payload.notification.title, {
                            body: payload.notification.body,
                            icon: '/pwa-192x192.png',
                            badge: '/pwa-192x192.png',
                            data: payload.data
                        });
                    });
                }
            }
        });
        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, []);

    // Native Web/PWA Order Alert Watcher + Live Tenant Order Polling (for logged-in Admin/Staff)
    const seenOrderIdsRef = useRef<Set<string> | null>(null);
    useEffect(() => {
        if (!currentUser) {
            seenOrderIdsRef.current = null;
            return;
        }
        const ordersList = Array.isArray(appData?.orders) ? appData.orders : [];
        if (seenOrderIdsRef.current === null) {
            seenOrderIdsRef.current = new Set(ordersList.map((o: any) => String(o.id)));
            return;
        }
        const newlyArrived = ordersList.filter((o: any) => !seenOrderIdsRef.current!.has(String(o.id)));
        if (newlyArrived.length === 0) return;

        newlyArrived.forEach((order: any) => {
            seenOrderIdsRef.current!.add(String(order.id));
            playNewOrderChime();
            const amount = Number(order.totalAmount || 0).toLocaleString('ar-EG');
            useStore.getState().addToast(
                `🔔 طلب أونلاين جديد #${order.id} من ${order.customerName || 'عميل'} (${amount} ج.م)`,
                'info'
            );
            triggerNativeOrderNotification({
                id: order.id,
                customerName: order.customerName,
                totalAmount: order.totalAmount,
                paymentMethod: order.paymentMethod,
                storeName: tenantBrand?.name || appData?.appCustomization?.brandName,
                icon: tenantBrand?.logoUrl || appData?.appCustomization?.logoUrl || '/pwa-192x192.png',
            });
        });
    }, [currentUser, appData?.orders, tenantBrand?.name, tenantBrand?.logoUrl]);

    useEffect(() => {
        if (!currentUser) return;
        const brandSlug = resolveTenantBrandId();
        if (!brandSlug) return;
        const token = getTenantSessionToken(brandSlug);
        if (!token) return;

        const pollOrders = async () => {
            if (document.visibilityState === 'hidden' || hasPendingErpSync()) return;
            try {
                const remote = await fetchTenantErpState(brandSlug, token);
                if (!remote || !Array.isArray(remote.orders)) return;
                const currentOrders = Array.isArray(useStore.getState().appData?.orders)
                    ? useStore.getState().appData!.orders
                    : [];
                const existingIds = new Set(currentOrders.map((o: any) => String(o.id)));
                const hasFresh = remote.orders.some((o: any) => !existingIds.has(String(o.id)));
                if (hasFresh) {
                    useStore.setState((state) => ({
                        appData: state.appData
                            ? {
                                  ...state.appData,
                                  orders: remote.orders,
                                  notifications: Array.isArray(remote.notifications)
                                      ? remote.notifications
                                      : state.appData.notifications,
                              }
                            : state.appData,
                    }));
                }
            } catch {}
        };

        const intervalId = window.setInterval(pollOrders, 20000);
        return () => window.clearInterval(intervalId);
    }, [currentUser]);

    const renderAdminContent = () => {
        if (!appData || !currentUser) return null;

        if (accessDenied) {
            return (
                <AccessDenied 
                    reason={accessDenied.reason} 
                    details={accessDenied.details}
                    onRetry={() => window.location.reload()}
                    onLogout={() => useStore.getState().logout()}
                />
            );
        }

        const {
            employees = [], advances = [], 
            attendance = [], payroll = [], suppliers = [],
            payments = [], expenses = [], 
            treasury = [],
            purchaseOrders = []
        } = appData;
        
        // Handle Interactive Reports routing
        if (activeSection === Section.Reports) {
            if (!hasPermission(Section.Reports)) {
                updateActiveSection(Section.Dashboard);
                return null;
            }
            if (activeReport === 'inventory') return <InventoryReports setActiveReport={setActiveReport} />;
            if (activeReport === 'sales') return <SalesReportView setActiveReport={setActiveReport} />;
            if (activeReport === 'employees') return <EmployeesReportView setActiveReport={setActiveReport} />;
            if (activeReport === 'financials') return <FinancialReportView setActiveReport={setActiveReport} />;
            if (activeReport === 'suppliers') return <SuppliersReportView setActiveReport={setActiveReport} />;
            return <Reports setActiveReport={setActiveReport} />;
        }

        if (activeSection !== Section.Dashboard && !hasPermission(activeSection)) {
            console.log('Redirecting to dashboard because hasPermission is false for', activeSection);
            updateActiveSection(Section.Dashboard);
            return null;
        }

        switch (activeSection) {
            case Section.Dashboard:
                switch (currentUser.role) {
                    case Role.Admin:
                        return <Dashboard setActiveSection={updateActiveSection} />;
                    case Role.Seller:
                        return <SellerDashboard currentUser={currentUser} setActiveSection={updateActiveSection} />;
                    case Role.BranchManager:
                        return <BranchManagerDashboard currentUser={currentUser} appData={appData} />;
                    case Role.Accountant:
                        return <AccountantDashboard appData={appData} />;
                    case Role.Cashier:
                        return <CashierDashboard currentUser={currentUser} setActiveSection={updateActiveSection} />;
                    default:
                        return <Dashboard setActiveSection={updateActiveSection} />;
                }
            case Section.Treasury: return <Treasury treasury={treasury} />;
            case Section.DailySales: return <DailySales currentUser={currentUser} />;
            case Section.StoreManagement: return <Inventory />;
            case Section.Purchasing: return <Purchasing />;
            case Section.Employees: return <Employees employees={employees} />;
            case Section.Advances: return <Advances advances={advances} addAdvance={addAdvance} updateAdvance={updateAdvance} deleteAdvance={deleteAdvance} employees={employees} />;
            case Section.Attendance: return <Attendance attendance={attendance} setAttendance={setAttendance} employees={employees} />;
            case Section.Payroll: return <Payroll payroll={payroll} addPayroll={addPayroll} updatePayroll={updatePayroll} deletePayroll={deletePayroll} employees={employees} />;
            case Section.Suppliers: return <Suppliers suppliers={suppliers} payments={payments} addPayment={addPayment} updatePayment={updatePayment} deletePayment={deletePayment} purchaseOrders={purchaseOrders} />;
            case Section.Expenses: return <Expenses expenses={expenses} addExpense={addExpense} updateExpense={updateExpense} deleteExpense={deleteExpense} />;
            case Section.DailyReview: return <DailyReview />;
            case Section.Orders: return <Orders />;
            case Section.Dropshipping: return <DropshippingHub />;
            case Section.Customers: return <Customers />;
            case Section.Promotions: return <Promotions />;
            case Section.Settings: return <Settings />;
            case Section.Notifications: return <Notifications />;
            case Section.Users: return <Users />;
            default: return <Dashboard setActiveSection={updateActiveSection} />;
        }
    };
    
    if (viewMode === 'store') {
        const activeSlug = resolveTenantBrandId();
        if (!activeSlug && !tenantBrand) {
            return <PlatformShowcaseDirectory />;
        }
        return (
            <>
                <Storefront setViewMode={setViewMode} />
                <NotificationPrompt />
            </>
        );
    }

    // --- Admin View Logic ---
    if (!currentUser) {
        return (
            <Suspense fallback={
                <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center gap-3 font-cairo" dir="rtl">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400/20 to-cyan-400/20 border border-amber-300/30 animate-pulse" />
                    <span className="text-xs font-extrabold text-amber-200/90 tracking-wide">جاري فتح بوابة الإدارة المؤمّنة...</span>
                </div>
            }>
                <LoginModal setViewMode={setViewMode} />
                <NotificationPrompt />
            </Suspense>
        );
    }

    if (isLoading || !isInitialized || !appData) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] p-6 space-y-6 font-cairo" dir="rtl">
                <div className="h-16 rounded-2xl bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.07] px-6 flex items-center justify-between animate-pulse">
                    <div className="w-40 h-4 rounded-full bg-slate-200 dark:bg-white/10" />
                    <div className="w-28 h-8 rounded-xl bg-slate-200 dark:bg-white/10" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[0, 1, 2, 3].map(i => (
                        <div key={i} className="h-28 rounded-2xl bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.07] p-5 space-y-3 animate-pulse">
                            <div className="w-24 h-3 rounded-full bg-slate-200 dark:bg-white/10" />
                            <div className="w-32 h-6 rounded-full bg-slate-200 dark:bg-white/15" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-slate-100 dark:bg-gray-900 min-h-screen font-cairo">
            <ToastContainer />
            <NotificationPrompt />
            <Suspense fallback={null}>
                <Header
                    toggleSidebar={toggleSidebar}
                    isSidebarOpen={isSidebarOpen}
                    setViewMode={setViewMode}
                />
                <Sidebar
                    isOpen={isSidebarOpen}
                    activeSection={activeSection}
                    setActiveSection={updateActiveSection}
                    hasPermission={hasPermission}
                    onClose={() => setSidebarOpen(false)}
                />
            </Suspense>
            <main className={`transition-all duration-300 ease-in-out pt-24 pb-8 px-4 sm:px-8 ${isSidebarOpen ? 'sm:mr-72' : 'sm:mr-20'}`}>
                <Suspense fallback={<div className="text-center p-8">جاري تحميل القسم...</div>}>
                    {renderAdminContent()}
                </Suspense>
            </main>
            {currentUser?.role === Role.Admin && (
                <Suspense fallback={null}>
                    <AdminChatbot />
                </Suspense>
            )}
        </div>
    );
};

export default App;