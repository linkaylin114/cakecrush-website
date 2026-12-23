/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CustomizerPage } from './pages/CustomizerPage';
import { CartPage } from './pages/CartPage';
import { SubmitRequestPage } from './pages/SubmitRequestPage';
import { RequestReceiptPage } from './pages/RequestReceiptPage';
import { SalesWorkspacePage } from './pages/SalesWorkspacePage';
import { PolicyAndContactPage } from './pages/PolicyAndContactPage';
import { ReadyCakesPage } from './pages/ReadyCakesPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { CollectionDetailPage } from './pages/CollectionDetailPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { AdminPage } from './pages/AdminPage';
import { EDITORIAL_EASE } from './components/EditorialMotion';
import { PageTransitionLoader } from './components/BakeryLoader';
import { CakeSliceCursor } from './components/CakeSliceCursor';

function AppShell() {
  const { pathname } = useApp();
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const isAdminRoute = normalized === '/admin' || normalized.startsWith('/admin/');

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-slate-800">
        <AdminPage />
        <ToastContainer />
      </div>
    );
  }

  const renderRoute = () => {
    if (normalized === '/') {
      return <HomePage />;
    }

    if (normalized === '/banh') {
      return <CatalogPage />;
    }

    if (normalized === '/banh-san') {
      return <ReadyCakesPage />;
    }

    if (normalized.startsWith('/banh/')) {
      const slug = decodeURIComponent(normalized.slice('/banh/'.length));
      return <ProductDetailPage slug={slug} />;
    }

    if (normalized === '/tu-thiet-ke') {
      return <CustomizerPage />;
    }

    if (normalized.startsWith('/tu-thiet-ke/')) {
      const categorySlug = decodeURIComponent(normalized.slice('/tu-thiet-ke/'.length));
      return <CustomizerPage categorySlug={categorySlug} />;
    }

    if (normalized === '/gio-hang') {
      return <CartPage />;
    }

    if (normalized === '/gui-yeu-cau') {
      return <SubmitRequestPage />;
    }

    if (normalized.startsWith('/yeu-cau/')) {
      const orderCode = decodeURIComponent(normalized.slice('/yeu-cau/'.length));
      return <RequestReceiptPage orderCode={orderCode} />;
    }

    if (normalized === '/bo-suu-tap') {
      return <CollectionsPage />;
    }

    if (normalized.startsWith('/bo-suu-tap/')) {
      const slug = decodeURIComponent(normalized.slice('/bo-suu-tap/'.length));
      return <CollectionDetailPage slug={slug} />;
    }

    if (normalized === '/tin-tuc') {
      return <BlogPage />;
    }

    if (normalized.startsWith('/tin-tuc/')) {
      return <BlogPostPage slug={decodeURIComponent(normalized.slice('/tin-tuc/'.length))} />;
    }

    // Unlisted internal Sales Workspace route (hidden from all public UI)
    if (normalized === '/sale') {
      return <SalesWorkspacePage />;
    }

    if (normalized === '/chinh-sach-dat-banh') {
      return <PolicyAndContactPage mode="policy" />;
    }

    if (normalized === '/lien-he') {
      return <PolicyAndContactPage mode="contact" />;
    }

    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-pink-soft text-text-body">
      <Header />
      <main className="flex-1">
        <PageTransitionLoader routeKey={normalized} />
        <AnimatePresence mode="wait">
          <motion.div
            key={normalized}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
          >
            {renderRoute()}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <ToastContainer />
      <CakeSliceCursor />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppProvider>
          <AppShell />
        </AppProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
