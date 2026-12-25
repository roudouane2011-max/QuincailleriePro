import React, { useState, useEffect, useRef } from 'react';
import { 
  Barcode, 
  Search, 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  CreditCard, 
  Banknote, 
  Users, 
  Printer, 
  Sparkles,
  ArrowRight,
  Clock
} from 'lucide-react';
import { 
  PosProductItem, 
  PosCategoryItem, 
  PosCustomerItem, 
  SaleLinePayload,
  ExecuteSaleResponse,
  ThermalReceiptPayload
} from '../../preload/electron-api';
import { CheckoutModal } from './CheckoutModal';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import { ParkedSalesModal } from './ParkedSalesModal';

interface PosViewProps {
  onBackToDashboard: () => void;
  cashierId: number;
}

export const PosView: React.FC<PosViewProps> = ({ onBackToDashboard, cashierId }) => {
  const [categories, setCategories] = useState<PosCategoryItem[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [products, setProducts] = useState<PosProductItem[]>([]);
  const [customers, setCustomers] = useState<PosCustomerItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<PosCustomerItem | null>(null);

  const [barcodeInput, setBarcodeInput] = useState('');
  const [cartLines, setCartLines] = useState<SaleLinePayload[]>([]);
  const [ticketNumber, setTicketNumber] = useState('');

  // Modals
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutDefaultMethod, setCheckoutDefaultMethod] = useState<'CASH' | 'CIB' | 'CREDIT'>('CASH');
  const [receiptModalData, setReceiptModalData] = useState<{ receipt: ThermalReceiptPayload; escposHex?: string } | null>(null);
  const [isParkedModalOpen, setIsParkedModalOpen] = useState(false);
  const [parkedCount, setParkedCount] = useState(0);
  const [notification, setNotification] = useState<{ msg: string; type: 'success' | 'warning' | 'error' } | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Scanner-First: Auto-focus barcode input
  const refocusBarcode = () => {
    if (!isCheckoutOpen && !receiptModalData && !isParkedModalOpen) {
      setTimeout(() => barcodeInputRef.current?.focus(), 50);
    }
  };

  const refreshParkedCount = async () => {
    if (window.electronAPI) {
      try {
        const list = await window.electronAPI.posGetParkedSales();
        setParkedCount(list.length);
      } catch {}
    }
  };

  useEffect(() => {
    const epoch = Date.now() % 10000;
    setTicketNumber(`#TK-2026-${String(epoch).padStart(4, '0')}`);

    // Load initial data
    if (window.electronAPI) {
      window.electronAPI.posGetCategories().then(setCategories).catch(console.error);
      window.electronAPI.posGetCustomers().then((custs) => {
        setCustomers(custs);
        if (custs.length > 0) setSelectedCustomer(custs[0]);
      }).catch(console.error);
      loadProducts('', null);
      refreshParkedCount();
    }

    refocusBarcode();

    // Automated test event listeners for screenshots
    const handleTestAddItems = async () => {
      if (window.electronAPI) {
        const p1 = await window.electronAPI.posLookupBarcode('6933528701025'); // REF-0002 (INGCO Hammer)
        const p2 = await window.electronAPI.posLookupBarcode('3253560306969'); // REF-0003 (STANLEY Tape)
        if (p1) addProductToCart(p1);
        if (p2) {
          addProductToCart(p2);
          addProductToCart(p2);
        }
        window.electronAPI.posGetCustomers().then((custs) => {
          const c2 = custs.find((c) => c.id === 2);
          if (c2) setSelectedCustomer(c2);
        });
      }
    };

    const handleTestOpenCheckout = () => {
      setIsCheckoutOpen(true);
    };

    const handleTestConfirmCheckout = async () => {
      setIsCheckoutOpen(false);
      if (window.electronAPI) {
        const res = await window.electronAPI.posExecuteSale({
          customerId: 1,
          customerName: 'زبون نقدي عابر / Client Comptoir',
          cashierId,
          paymentMethod: 'CASH',
          amountReceived: 4480,
          lines: [
            {
              productId: 10,
              productName: 'أنبوب متعدد الطبقات 16 PEX-AL-PEX (1م)',
              barcode: '6137890123456',
              unitSymbol: 'م ط',
              quantity: 1,
              unitPrice: 180,
              costPrice: 120,
              lineTotal: 180
            },
            {
              productId: 5,
              productName: 'حنفيّة مغسلة كروم فاخرة',
              barcode: '6131234567890',
              unitSymbol: 'قطعة',
              quantity: 1,
              unitPrice: 4300,
              costPrice: 3200,
              lineTotal: 4300
            }
          ]
        });
        if (res.success && res.saleId) {
          const escRes = await window.electronAPI.posGenerateEscpos(res.saleId);
          if (escRes.data) {
            setReceiptModalData({ receipt: escRes.data, escposHex: escRes.escpos?.rawHex });
          }
        }
      }
    };

    const handleTestShowReceipt = (e: any) => {
      if (e.detail) {
        setReceiptModalData(e.detail);
      }
    };

    window.addEventListener('test:pos-add-sample-items', handleTestAddItems);
    window.addEventListener('test:open-checkout', handleTestOpenCheckout);
    window.addEventListener('test:confirm-checkout', handleTestConfirmCheckout);
    window.addEventListener('test:show-receipt', handleTestShowReceipt);

    return () => {
      window.removeEventListener('test:pos-add-sample-items', handleTestAddItems);
      window.removeEventListener('test:open-checkout', handleTestOpenCheckout);
      window.removeEventListener('test:confirm-checkout', handleTestConfirmCheckout);
      window.removeEventListener('test:show-receipt', handleTestShowReceipt);
    };
  }, []);

  const loadProducts = (query: string, catId: number | null) => {
    if (window.electronAPI) {
      window.electronAPI.posSearchProducts({ query, categoryId: catId }).then(setProducts).catch(console.error);
    }
  };

  const handleParkSale = async () => {
    if (cartLines.length === 0) {
      showNotification('سلة المبيعات فارغة! لا يمكن تعليق فاتورة بلا مواد.', 'warning');
      refocusBarcode();
      return;
    }

    const defaultName = selectedCustomer && selectedCustomer.id !== 1
      ? `فاتورة ${selectedCustomer.name} (${cartLines.length} مواد)`
      : `فاتورة معلقة #${ticketNumber.replace('#', '')} (${cartLines.length} مواد)`;

    if (window.electronAPI) {
      const res = await window.electronAPI.posParkSale({
        parkName: defaultName,
        customerId: selectedCustomer?.id || 1,
        cartJson: JSON.stringify(cartLines),
        cashierId
      });

      if (res.success) {
        showNotification(`تم تعليق الفاتورة بنجاح: ${defaultName} [F6]`, 'success');
        setCartLines([]);
        const epoch = Date.now() % 10000;
        setTicketNumber(`#TK-2026-${String(epoch).padStart(4, '0')}`);
        refreshParkedCount();
      } else {
        showNotification(res.error || 'فشل تعليق الفاتورة', 'error');
      }
    }
    refocusBarcode();
  };

  const handleRecallSale = async (parkId: number) => {
    if (window.electronAPI) {
      const res = await window.electronAPI.posRecallParkedSale(parkId);
      if (res.success && res.cart) {
        setCartLines(res.cart);
        if (res.customerId) {
          const foundCust = customers.find((c) => c.id === res.customerId);
          if (foundCust) setSelectedCustomer(foundCust);
        }
        setIsParkedModalOpen(false);
        showNotification(`تم استرجاع الفاتورة بنجاح: ${res.parkName || ''} (${res.cart.length} مواد)`, 'success');
        refreshParkedCount();
      } else {
        showNotification(res.error || 'فشل استرجاع الفاتورة', 'error');
      }
    }
    refocusBarcode();
  };

  // Keyboard Shortcuts (F1..F12)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCheckoutOpen || receiptModalData || isParkedModalOpen) return;

      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
        barcodeInputRef.current?.select();
      } else if (e.key === 'F3') {
        e.preventDefault();
        handleClearCart();
      } else if (e.key === 'F6') {
        e.preventDefault();
        handleParkSale();
      } else if (e.key === 'F7') {
        e.preventDefault();
        setIsParkedModalOpen(true);
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (cartLines.length > 0) {
          setCheckoutDefaultMethod('CASH');
          setIsCheckoutOpen(true);
        } else {
          showNotification('سلة المبيعات فارغة! أضف مواد قبل الدفع.', 'warning');
        }
      } else if (e.key === 'F10') {
        e.preventDefault();
        if (cartLines.length > 0) {
          setCheckoutDefaultMethod('CIB');
          setIsCheckoutOpen(true);
        } else {
          showNotification('سلة المبيعات فارغة! أضف مواد قبل الدفع.', 'warning');
        }
      } else if (e.key === 'F11') {
        e.preventDefault();
        if (cartLines.length > 0) {
          setCheckoutDefaultMethod('CREDIT');
          setIsCheckoutOpen(true);
        } else {
          showNotification('سلة المبيعات فارغة! أضف مواد قبل الدفع.', 'warning');
        }
      } else if (e.key === 'F12') {
        e.preventDefault();
        if (cartLines.length > 0) {
          setCheckoutDefaultMethod('CASH');
          setIsCheckoutOpen(true);
        } else {
          showNotification('سلة المبيعات فارغة! أضف مواد قبل الاعتماد.', 'warning');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cartLines, isCheckoutOpen, receiptModalData, isParkedModalOpen, selectedCustomer, ticketNumber]);

  const showNotification = (msg: string, type: 'success' | 'warning' | 'error') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = barcodeInput.trim();
    if (!query) return;

    if (window.electronAPI) {
      const match = await window.electronAPI.posLookupBarcode(query);
      if (match) {
        addProductToCart(match);
        setBarcodeInput('');
      } else {
        showNotification(`المنتج غير موجود: ${query}`, 'error');
      }
    }
    refocusBarcode();
  };

  const addProductToCart = (p: PosProductItem) => {
    setCartLines((prev) => {
      const existing = prev.find((l) => l.productId === p.id);
      if (existing) {
        return prev.map((l) => 
          l.productId === p.id 
            ? { ...l, quantity: l.quantity + 1, lineTotal: (l.quantity + 1) * l.unitPrice }
            : l
        );
      } else {
        return [
          ...prev,
          {
            productId: p.id,
            productName: p.nameAr,
            barcode: p.barcode,
            unitSymbol: p.unitSymbol,
            quantity: 1,
            unitPrice: p.sellingPrice,
            costPrice: p.purchasePrice,
            lineTotal: p.sellingPrice,
          }
        ];
      }
    });
    refocusBarcode();
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCartLines((prev) => {
      return prev.map((l) => {
        if (l.productId === productId) {
          const nextQty = Math.max(1, l.quantity + delta);
          return { ...l, quantity: nextQty, lineTotal: nextQty * l.unitPrice };
        }
        return l;
      });
    });
    refocusBarcode();
  };

  const removeLine = (productId: number) => {
    setCartLines((prev) => prev.filter((l) => l.productId !== productId));
    refocusBarcode();
  };

  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);

  const handleClearCart = () => {
    if (cartLines.length > 0) {
      setIsConfirmClearOpen(true);
    }
    refocusBarcode();
  };

  const confirmClearCart = () => {
    setCartLines([]);
    setIsConfirmClearOpen(false);
    showNotification('تم تفريغ سلة المشتريات بالكامل.', 'warning');
    refocusBarcode();
  };

  // Totals
  const subtotal = cartLines.reduce((acc, l) => acc + l.lineTotal, 0);
  const totalItemsCount = cartLines.reduce((acc, l) => acc + l.quantity, 0);
  const netTotal = subtotal;

  const handleSaleSuccess = async (res: ExecuteSaleResponse, printReceipt: boolean) => {
    setIsCheckoutOpen(false);
    showNotification(`تم تسجيل الفاتورة بنجاح: ${res.invoiceNumber}`, 'success');

    if (printReceipt && res.saleId && window.electronAPI) {
      const escRes = await window.electronAPI.posGenerateEscpos(res.saleId);
      if (escRes.data) {
        setReceiptModalData({
          receipt: escRes.data,
          escposHex: escRes.escpos?.rawHex,
        });
      }
    }

    setCartLines([]);
    const epoch = Date.now() % 10000;
    setTicketNumber(`#TK-2026-${String(epoch).padStart(4, '0')}`);
    refocusBarcode();
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      backgroundColor: 'var(--color-bg-surface)',
      color: 'var(--color-text-main)',
      direction: 'rtl',
      fontFamily: 'Almarai, sans-serif'
    }}>
      {/* Top POS Toolbar */}
      <div style={{
        height: '56px',
        backgroundColor: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            onClick={onBackToDashboard}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-surface)',
              color: 'var(--color-text-main)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 600
            }}
          >
            <ArrowRight size={16} />
            <span>لوحة التحكم الرئيسية</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '6px',
              backgroundColor: 'rgba(37, 99, 235, 0.15)',
              color: 'var(--color-primary-lighter)',
              fontSize: '11px',
              fontWeight: 700
            }}>
              <ShoppingBag size={14} />
              نقطة البيع (POS) — شاشة الكاشير
            </span>
            <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
              رقم التذكرة: <strong style={{ color: 'var(--color-accent)' }}>{ticketNumber}</strong>
            </span>
          </div>
        </div>

        {notification && (
          <div style={{
            padding: '6px 14px',
            borderRadius: '6px',
            backgroundColor: notification.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
            border: `1px solid ${notification.type === 'success' ? 'var(--color-success)' : 'var(--color-accent)'}`,
            color: notification.type === 'success' ? 'var(--color-success-light)' : 'var(--color-accent-light)',
            fontSize: '12px',
            fontWeight: 700
          }}>
            {notification.msg}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* F7 Parked Sales Button with Counter Badge */}
          <button
            id="btn-open-parked-modal-f7"
            onClick={() => setIsParkedModalOpen(true)}
            title="عرض الفواتير المعلقة في قائمة الانتظار واسترجاعها [F7]"
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              backgroundColor: parkedCount > 0 ? 'rgba(245, 158, 11, 0.15)' : 'var(--color-bg-surface)',
              border: `1px solid ${parkedCount > 0 ? 'var(--color-accent)' : 'var(--color-border)'}`,
              color: parkedCount > 0 ? 'var(--color-accent)' : 'var(--color-text-muted)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease'
            }}
          >
            <Clock size={14} />
            <span>المعلقة [F7]</span>
            {parkedCount > 0 && (
              <span style={{
                padding: '1px 6px',
                borderRadius: '10px',
                backgroundColor: 'var(--color-accent)',
                color: 'var(--color-text-inverse)',
                fontSize: '10.5px',
                fontWeight: 800
              }}>
                {parkedCount}
              </span>
            )}
          </button>

          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
            محطة العمل: <strong style={{ color: 'var(--color-bg-elevated)' }}>#01 الدار البيضاء</strong>
          </span>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: 'var(--color-success)',
            boxShadow: '0 0 8px var(--color-success)'
          }} />
        </div>
      </div>

      {/* Main 2-Column POS Workspace */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Right Side: Products Catalog & Search (Scanner First) */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          borderLeft: '1px solid var(--color-border)',
          overflow: 'hidden'
        }}>
          {/* Barcode Search Header */}
          <div style={{
            padding: '14px 20px',
            backgroundColor: 'var(--color-bg-surface)',
            borderBottom: '1px solid var(--color-border)'
          }}>
            <form onSubmit={handleBarcodeSubmit} style={{ display: 'flex', gap: '10px' }}>
              <div style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'var(--color-bg-surface)',
                border: '1.5px solid var(--color-border)',
                borderRadius: '8px',
                padding: '0 12px',
                transition: 'border-color 0.2s',
              }}>
                <Barcode size={22} style={{ color: 'var(--color-accent)', marginLeft: '10px' }} />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => {
                    setBarcodeInput(e.target.value);
                    loadProducts(e.target.value, selectedCatId);
                  }}
                  placeholder="امسح الباركود أو ابحث عن السلعة / [F2] للتركيز المباشر..."
                  style={{
                    flex: 1,
                    height: '42px',
                    background: 'none',
                    border: 'none',
                    outline: 'none',
                    color: 'var(--color-text-main)',
                    fontFamily: 'Almarai, sans-serif',
                    fontSize: '14px',
                    fontWeight: 600
                  }}
                />
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '4px',
                  backgroundColor: 'rgba(245, 158, 11, 0.1)',
                  color: 'var(--color-accent)',
                  fontSize: '11px',
                  fontWeight: 700
                }}>
                  F2
                </span>
              </div>
              <button
                type="submit"
                style={{
                  padding: '0 20px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--color-text-main)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 700,
                  fontSize: '13px'
                }}
              >
                <Search size={18} />
                بحث
              </button>
            </form>

            {/* Category Pills Bar */}
            <div style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingTop: '12px',
              scrollbarWidth: 'none'
            }}>
              <button
                onClick={() => {
                  setSelectedCatId(null);
                  loadProducts(barcodeInput, null);
                  refocusBarcode();
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  border: selectedCatId === null ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
                  backgroundColor: selectedCatId === null ? 'var(--color-primary)' : 'var(--color-bg-surface)',
                  color: selectedCatId === null ? 'var(--color-text-main)' : 'var(--color-text-muted)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                الكل
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCatId(cat.id);
                    loadProducts(barcodeInput, cat.id);
                    refocusBarcode();
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: selectedCatId === cat.id ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
                    backgroundColor: selectedCatId === cat.id ? 'var(--color-primary)' : 'var(--color-bg-surface)',
                    color: selectedCatId === cat.id ? 'var(--color-text-main)' : 'var(--color-text-muted)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {cat.nameAr}
                </button>
              ))}
            </div>
          </div>

          {/* Products Cards Grid */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 20px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
            gap: '12px',
            alignContent: 'flex-start'
          }}>
            {products.map((p) => (
              <div
                key={p.id}
                id={`product-card-${p.id}`}
                onClick={() => addProductToCart(p)}
                style={{
                  backgroundColor: 'var(--color-bg-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '12px',
                  padding: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  height: '130px',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-accent)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(245, 158, 11, 0.12)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-border)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Card Top: Ref & Stock */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: 'var(--color-text-muted)',
                    backgroundColor: 'var(--color-bg-surface)',
                    padding: '2px 6px',
                    borderRadius: '4px'
                  }}>
                    {p.internalRef}
                  </span>

                  <span style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '10px',
                    fontWeight: 700,
                    color: p.isOutOfStock ? 'var(--color-danger)' : (p.isLowStock ? 'var(--color-accent)' : 'var(--color-success)')
                  }}>
                    <span style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: p.isOutOfStock ? 'var(--color-danger)' : (p.isLowStock ? 'var(--color-accent)' : 'var(--color-success)')
                    }} />
                    {p.currentStock} {p.unitSymbol}
                  </span>
                </div>

                {/* Card Name */}
                <div style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--color-text-main)',
                  lineHeight: 1.3,
                  marginTop: '6px',
                  overflow: 'hidden',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical'
                }}>
                  {p.nameAr}
                </div>

                {/* Card Bottom: Price and Unit */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  borderTop: '1px solid var(--color-border)',
                  paddingTop: '6px',
                  marginTop: '6px'
                }}>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--color-accent)'
                  }}>
                    {p.sellingPrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                    {p.unitSymbol}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Left Side: Cart Panel & Checkout Controller */}
        <div style={{
          width: '420px',
          backgroundColor: 'var(--color-bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0
        }}>
          {/* Customer Selection & Cart Header */}
          <div style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                سلة المبيعات ({totalItemsCount} مادة)
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  id="btn-park-sale-f6"
                  onClick={handleParkSale}
                  disabled={cartLines.length === 0}
                  title="تعليق الفاتورة الحالية في قائمة الانتظار [F6]"
                  style={{
                    background: 'none',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    borderRadius: '6px',
                    padding: '3px 8px',
                    color: cartLines.length > 0 ? 'var(--color-accent)' : 'var(--color-text-muted)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: cartLines.length > 0 ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Clock size={12} />
                  تعليق [F6]
                </button>
                <button
                  onClick={handleClearCart}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-danger)',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Trash2 size={12} />
                  تفريغ [F3]
                </button>
              </div>
            </div>

            {/* Customer Dropdown */}
            <div>
              <select
                value={selectedCustomer?.id || 1}
                onChange={(e) => {
                  const cId = parseInt(e.target.value);
                  const found = customers.find((c) => c.id === cId);
                  if (found) setSelectedCustomer(found);
                  refocusBarcode();
                }}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-main)',
                  fontSize: '12px',
                  fontFamily: 'Almarai, sans-serif',
                  outline: 'none'
                }}
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.balance > 0 ? `(دين: ${c.balance.toLocaleString('fr-FR')} د.ج)` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cart Items Table */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
            {cartLines.length === 0 ? (
              <div style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-text-muted)',
                textAlign: 'center',
                padding: '20px'
              }}>
                <ShoppingBag size={40} style={{ opacity: 0.3, marginBottom: '12px' }} />
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                  سلة المبيعات فارغة
                </div>
                <div style={{ fontSize: '11px', marginTop: '4px', lineHeight: 1.4 }}>
                  امسح الباركود أو انقر على سلعة لإضافتها مباشرة
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {cartLines.map((line) => (
                  <div
                    key={line.productId}
                    style={{
                      backgroundColor: 'var(--color-bg-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      padding: '10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)', flex: 1 }}>
                        {line.productName}
                      </span>
                      <button
                        onClick={() => removeLine(line.productId)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-danger)',
                          cursor: 'pointer',
                          padding: '2px'
                        }}
                      >
                        ✕
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {/* Qty controls */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          onClick={() => updateQuantity(line.productId, -1)}
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '4px',
                            border: '1px solid var(--color-border)',
                            backgroundColor: 'var(--color-bg-surface)',
                            color: 'var(--color-text-main)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Minus size={12} />
                        </button>

                        <span style={{
                          fontSize: '13px',
                          fontWeight: 800,
                          minWidth: '24px',
                          textAlign: 'center',
                          color: 'var(--color-text-main)'
                        }}>
                          {line.quantity}
                        </span>

                        <button
                          onClick={() => updateQuantity(line.productId, 1)}
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '4px',
                            border: '1px solid var(--color-border)',
                            backgroundColor: 'var(--color-bg-surface)',
                            color: 'var(--color-text-main)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Plus size={12} />
                        </button>
                        <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                          {line.unitSymbol}
                        </span>
                      </div>

                      {/* Line Total */}
                      <div style={{ textAlign: 'left' }}>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-accent)' }}>
                          {line.lineTotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
                        </span>
                        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                          ({line.unitPrice.toFixed(2)} د.ج / {line.unitSymbol})
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totals & Fast Actions */}
          <div style={{
            padding: '14px 16px',
            borderTop: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--color-text-muted)' }}>
              <span>المجموع الفرعي:</span>
              <span>{subtotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--color-text-muted)' }}>
              <span>الخصم الممنوح:</span>
              <span>0.00 د.ج</span>
            </div>

            {/* Glowing Big Net Total */}
            <div style={{
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <span style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                  المجموع الصافي للدفع:
                </span>
                <span style={{ fontSize: '24px', fontWeight: 800, color: 'var(--color-accent)' }}>
                  {netTotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <span style={{
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--color-accent)',
                padding: '4px 8px',
                borderRadius: '6px',
                backgroundColor: 'rgba(245, 158, 11, 0.15)'
              }}>
                د.ج DZD
              </span>
            </div>

            {/* Quick Pay Buttons: F9, F10, F11 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <button
                onClick={() => {
                  if (cartLines.length > 0) {
                    setCheckoutDefaultMethod('CASH');
                    setIsCheckoutOpen(true);
                  }
                }}
                disabled={cartLines.length === 0}
                style={{
                  padding: '8px 4px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: cartLines.length > 0 ? 'var(--color-accent)' : 'var(--color-text-muted)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: cartLines.length > 0 ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}
              >
                <Banknote size={14} />
                <span>نقداً [F9]</span>
              </button>

              <button
                onClick={() => {
                  if (cartLines.length > 0) {
                    setCheckoutDefaultMethod('CIB');
                    setIsCheckoutOpen(true);
                  }
                }}
                disabled={cartLines.length === 0}
                style={{
                  padding: '8px 4px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: cartLines.length > 0 ? 'var(--color-primary-lighter)' : 'var(--color-text-muted)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: cartLines.length > 0 ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}
              >
                <CreditCard size={14} />
                <span>بطاقة [F10]</span>
              </button>

              <button
                onClick={() => {
                  if (cartLines.length > 0) {
                    setCheckoutDefaultMethod('CREDIT');
                    setIsCheckoutOpen(true);
                  }
                }}
                disabled={cartLines.length === 0}
                style={{
                  padding: '8px 4px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: cartLines.length > 0 ? 'var(--color-accent-light)' : 'var(--color-text-muted)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: cartLines.length > 0 ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px'
                }}
              >
                <Users size={14} />
                <span>على الحساب [F11]</span>
              </button>
            </div>

            {/* F12 Master Checkout Button */}
            <button
              onClick={() => {
                if (cartLines.length > 0) {
                  setCheckoutDefaultMethod('CASH');
                  setIsCheckoutOpen(true);
                }
              }}
              disabled={cartLines.length === 0}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: cartLines.length > 0 ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                color: 'var(--color-text-main)',
                fontFamily: 'Almarai, sans-serif',
                fontSize: '14px',
                fontWeight: 800,
                cursor: cartLines.length > 0 ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: cartLines.length > 0 ? '0 4px 14px rgba(37, 99, 235, 0.4)' : 'none'
              }}
            >
              <Printer size={18} />
              <span>✓ اعتماد وطباعة الفاتورة [F12]</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Clear Modal (F3 Mandatory Gate) */}
      {isConfirmClearOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(6, 10, 20, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          direction: 'rtl',
          fontFamily: 'Almarai, sans-serif'
        }}>
          <div style={{
            width: '420px',
            backgroundColor: 'var(--color-bg-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)'
          }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--color-danger)' }}>
              تأكيد تفريغ سلة المبيعات [F3]
            </h3>
            <p style={{ margin: '12px 0 20px', fontSize: '13px', color: 'var(--color-text-main)', lineHeight: 1.5 }}>
              هل أنت متأكد من تفريغ كافة المواد ({totalItemsCount} مادة) من السلة الحالية؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => {
                  setIsConfirmClearOpen(false);
                  refocusBarcode();
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'transparent',
                  color: 'var(--color-text-muted)',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontFamily: 'Almarai, sans-serif'
                }}
              >
                إلغاء والتراجع
              </button>
              <button
                onClick={confirmClearCart}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--color-danger)',
                  color: 'var(--color-text-main)',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 800,
                  fontFamily: 'Almarai, sans-serif'
                }}
              >
                نعم، تفريغ السلة الآن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <CheckoutModal
          total={netTotal}
          cartLines={cartLines}
          selectedCustomer={selectedCustomer}
          cashierId={cashierId}
          initialMethod={checkoutDefaultMethod}
          onClose={() => {
            setIsCheckoutOpen(false);
            refocusBarcode();
          }}
          onSuccess={handleSaleSuccess}
        />
      )}

      {/* Thermal Receipt Preview Modal */}
      {receiptModalData && (
        <ReceiptPreviewModal
          receipt={receiptModalData.receipt}
          escposHex={receiptModalData.escposHex}
          onClose={() => {
            setReceiptModalData(null);
            refocusBarcode();
          }}
        />
      )}

      {/* Parked Sales (Hold & Recall) Modal [F7] */}
      {isParkedModalOpen && (
        <ParkedSalesModal
          onClose={() => {
            setIsParkedModalOpen(false);
            refocusBarcode();
          }}
          onRecall={handleRecallSale}
        />
      )}
    </div>
  );
};
