/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  Users, 
  MessageSquare, 
  FileJson, 
  Download, 
  Trash2, 
  Loader2, 
  AlertCircle,
  CheckCircle2,
  Table as TableIcon,
  Sun,
  Moon,
  Settings,
  PlusCircle,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { parseAttendanceMessages, AttendanceRecord } from './services/geminiService';

const DEFAULT_REFERENCE = `أدهم عمر محمد محمد - 16445
آلاء عبدالوهاب سيد - 16215
أسماء أشرف سعيد عبدالعزيز - 17335
محمود صالح إبراهيم صالح (صالح) - 16635
ماريهان سيد حنفي السيد - 15110
ندى محمد شحات محمد - 14540
عمرو محمد نور أحمد لطفي - 15752
محمود فرج محمود زكي - 15180
محمد عيد سيد زعفراني (زعفراني / زعفران) - 6273
رضوي حمدي أحمد أحمد علي - 15250
ميادة محمود أمين محمود - 11442
عبدالغني حسانين عبدالغني - 12891
هاني محمد عبداللطيف إبراهيم - 17406
هشام محمود - 20234
حسين عادل حسين محمد - 15054
محمد اشرف يسري امين (موكشا / موكشة) - 12910
محمد عوض محمد حسين (عوض) - 6627
محمد أسامة سيد سيف - 17405
ندي عمرو حسن - 17560
نهال كمال أحمد إسماعيل - 9602
ساره خالد فريد - 14419
محمد رمضان كامل محمد (زهيري) - 15652`;

export default function App() {
  const [referenceText, setReferenceText] = useState(DEFAULT_REFERENCE);
  const [messagesText, setMessagesText] = useState('');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showRefEditor, setShowRefEditor] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const savedRef = localStorage.getItem('attendance_reference');
    if (savedRef) setReferenceText(savedRef);
    
    const savedTheme = localStorage.getItem('attendance_theme');
    if (savedTheme === 'dark') setIsDarkMode(true);
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('attendance_reference', referenceText);
  }, [referenceText]);

  useEffect(() => {
    localStorage.setItem('attendance_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleProcess = async () => {
    if (!messagesText.trim()) {
      setError('يرجى إدخال رسائل الواتساب أولاً');
      return;
    }
    setError(null);
    setIsLoading(true);
    setStatus('جاري تحليل البيانات بذكاء...');

    try {
      const results = await parseAttendanceMessages(messagesText, referenceText);
      setRecords(results);
      setStatus(`تم استخراج ${results.length} سجل بنجاح`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
    } finally {
      setIsLoading(false);
    }
  };

  const exportToExcel = () => {
    if (records.length === 0) return;

    const worksheet = XLSX.utils.json_to_sheet(records.map(r => ({
      'الاسم': r.employeeName,
      'الرقم الوظيفي': r.employeeId,
      'التاريخ': r.date,
      'نوع الإذن': r.type,
      'المدة': r.duration || '-',
      'النص الأصلي': r.originalText
    })));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');
    XLSX.writeFile(workbook, `حضور_وانصراف_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const clearMessages = () => {
    setMessagesText('');
    setRecords([]);
    setError(null);
    setStatus(null);
  };

  return (
    <div className={`min-h-screen transition-colors duration-500 ${isDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} font-sans p-4 md:p-8 dir-rtl overflow-x-hidden`} dir="rtl">
      <div className="max-w-6xl mx-auto space-y-8 relative">
        
        {/* Background blobs for depth */}
        <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none opacity-20 dark:opacity-40">
          <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-400 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-400 rounded-full blur-[120px] animate-pulse delay-700" />
        </div>

        {/* Header */}
        <header className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div className="flex items-center gap-4">
            <motion.div 
              whileHover={{ rotate: 10, scale: 1.1 }}
              className="p-4 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl shadow-xl shadow-blue-200 dark:shadow-none"
            >
              <ClipboardList className="w-9 h-9 text-white" />
            </motion.div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400">متغيرات الحضور</h1>
              <p className="text-slate-500 dark:text-slate-400 font-medium">حوّل رسائل الواتساب إلى تقارير احترافية</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm hover:border-blue-400 transition-all text-slate-600 dark:text-slate-400"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button 
              onClick={() => setShowRefEditor(!showRefEditor)}
              className={`p-3 border rounded-xl flex items-center gap-2 transition-all ${
                showRefEditor 
                  ? 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-900/30 dark:border-blue-700 dark:text-blue-400' 
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Settings className="w-5 h-5" />
              <span className="hidden sm:inline font-bold">إدارة الموظفين</span>
            </button>
          </div>
        </header>

        {/* Global Action Bar when data exists */}
        <AnimatePresence>
          {records.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex justify-center"
            >
              <div className="flex gap-2 p-2 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
                <button 
                  onClick={exportToExcel}
                  className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-xl font-bold shadow-lg shadow-green-100 dark:shadow-none hover:bg-green-700 transition-all active:scale-[0.97]"
                >
                  <Download className="w-5 h-5" />
                  تصدير ملف إكسيل
                </button>
                <button 
                  onClick={clearMessages}
                  className="flex items-center gap-2 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl font-bold hover:text-red-500 transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                  مسح
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main content grid */}
          <div className={`space-y-8 ${showRefEditor ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* WhatsApp Messages Input */}
              <section className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6 relative group border-b-4 border-b-green-500">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-green-600">
                    <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <MessageSquare className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-bold">رسائل الواتساب</h2>
                  </div>
                  <FileText className="w-8 h-8 text-slate-100 dark:text-slate-800 absolute top-8 left-8" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  انسخ النص مباشرة من الواتساب وألصقه بالأسفل. سيقوم النظام بذكاء باستخراج الأسماء والتواريخ وأنواع الأذونات.
                </p>
                <textarea 
                  value={messagesText}
                  onChange={(e) => setMessagesText(e.target.value)}
                  placeholder="مثال:&#10;رضوي حمدي اذن انصراف ساعة 3/5&#10;موكشه اذن ساعة 4/5"
                  className="w-full min-h-[350px] p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-green-500/10 focus:border-green-500 outline-none transition-all font-sans text-base leading-relaxed placeholder:text-slate-300"
                />
                <button 
                  onClick={handleProcess}
                  disabled={isLoading || !messagesText.trim()}
                  className="w-full py-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-3 shadow-xl shadow-blue-200 dark:shadow-none hover:shadow-2xl hover:scale-[1.01] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-7 h-7 animate-spin" />
                      جاري تحليل البيانات...
                    </>
                  ) : (
                    <>
                      <div className="p-1 px-2 border-2 border-white/30 rounded-md group-hover:bg-white/10">AI</div>
                      معالجة ذكية للبيانات
                    </>
                  )}
                </button>
              </section>

              {/* Results Preview */}
              <section className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-sm border border-slate-200 dark:border-slate-800 h-full flex flex-col min-h-[500px]">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3 text-purple-600">
                    <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                      <TableIcon className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-bold">البيانات المستخرجة</h2>
                  </div>
                  {records.length > 0 && (
                    <span className="px-4 py-1.5 bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 rounded-full text-xs font-black tracking-widest uppercase">
                      {records.length} سجل
                    </span>
                  )}
                </div>

                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div 
                      key="error"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 rounded-2xl flex items-center gap-4 text-red-600 dark:text-red-400"
                    >
                      <AlertCircle className="w-6 h-6 shrink-0" />
                      <p className="font-bold">{error}</p>
                    </motion.div>
                  )}
                  {status && !error && (
                    <motion.div 
                      key="status"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="mb-6 p-4 bg-green-50 dark:bg-green-950/30 border border-green-100 dark:border-green-900/50 rounded-2xl flex items-center gap-4 text-green-700 dark:text-green-400"
                    >
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                      <p className="font-bold">{status}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex-1 overflow-visible border border-slate-100 dark:border-slate-800 rounded-2xl bg-slate-50/30 dark:bg-slate-950/30">
                  {records.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-right border-collapse">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-800/50">
                            <th className="p-5 font-black text-slate-600 dark:text-slate-400 text-xs uppercase tracking-tighter">الموظف</th>
                            <th className="p-5 font-black text-slate-600 dark:text-slate-400 text-xs uppercase tracking-tighter">الرقم الوظيفي</th>
                            <th className="p-5 font-black text-slate-600 dark:text-slate-400 text-xs uppercase tracking-tighter">نوع الإذن</th>
                            <th className="p-5 font-black text-slate-600 dark:text-slate-400 text-xs uppercase tracking-tighter text-center">التاريخ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {records.map((record, idx) => (
                            <motion.tr 
                              key={idx}
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              className="group hover:bg-white dark:hover:bg-slate-800/30 transition-all cursor-default"
                            >
                              <td className="p-5">
                                <div className="font-extrabold text-slate-800 dark:text-slate-100">{record.employeeName}</div>
                              </td>
                              <td className="p-5">
                                <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                                  {record.employeeId || '—'}
                                </span>
                              </td>
                              <td className="p-5">
                                <div className="flex flex-col gap-1">
                                  <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-black w-fit uppercase ${
                                    record.type.includes('سنوي') ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' : 
                                    record.type.includes('مرضي') ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                                    record.type.includes('انصراف') ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                                    'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                  }`}>
                                    {record.type}
                                  </span>
                                  {record.duration && (
                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">المدة: {record.duration}</span>
                                  )}
                                </div>
                              </td>
                              <td className="p-5 text-center">
                                <div className="font-bold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl inline-block border border-slate-200 dark:border-slate-700">
                                  {record.date}
                                </div>
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-slate-300 dark:text-slate-700 p-8 text-center group">
                      <div className="w-24 h-24 bg-white dark:bg-slate-900 rounded-[2.5rem] flex items-center justify-center mb-6 shadow-2xl group-hover:scale-110 transition-transform duration-500 border border-slate-50 dark:border-slate-800">
                        <TableIcon className="w-12 h-12 text-blue-400/50" />
                      </div>
                      <h3 className="text-xl font-extrabold text-slate-400 dark:text-slate-500">جاري مراجعة البيانات</h3>
                      <p className="text-sm mt-3 opacity-60">سيتم استعراض النتائج فور المعالجة</p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>

          {/* Reference List Sidebar */}
          <AnimatePresence>
            {showRefEditor && (
              <motion.aside 
                initial={{ opacity: 0, x: 20, width: 0 }}
                animate={{ opacity: 1, x: 0, width: 'auto' }}
                exit={{ opacity: 0, x: 20, width: 0 }}
                className="lg:col-span-4 sticky top-8"
              >
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-2xl border-l-4 border-l-blue-600 dark:border-slate-800 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-blue-600">
                      <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <Users className="w-6 h-6" />
                      </div>
                      <h2 className="text-xl font-bold">قائمة الموظفين</h2>
                    </div>
                    <button onClick={() => setShowRefEditor(false)} className="text-slate-400 hover:text-slate-600">
                      إغلاق
                    </button>
                  </div>
                  <div className="p-5 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/30">
                    <div className="flex items-start gap-3">
                      <PlusCircle className="w-5 h-5 text-blue-600 mt-1 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-blue-900 dark:text-blue-300">إضافة موظف جديد؟</p>
                        <p className="text-xs text-blue-700/70 dark:text-blue-400/70 mt-1">اكتب "الاسم - الرقم" في سطر جديد. يمكنك أيضاً إضافة لقب بين قوسين (مثال: موكشا).</p>
                      </div>
                    </div>
                  </div>
                  <textarea 
                    value={referenceText}
                    onChange={(e) => setReferenceText(e.target.value)}
                    placeholder="مثال:&#10;احمد الطيب (تيتو) - 1001"
                    className="w-full min-h-[500px] p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-mono text-sm leading-relaxed"
                  />
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center uppercase font-black tracking-widest">
                      يتم حفظ القائمة تلقائياً في المتصفح
                    </p>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </main>
        
        {/* Footer */}
        <footer className="pt-16 pb-8 text-center space-y-4">
          <div className="h-px w-32 bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-800 to-transparent mx-auto" />
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-slate-400 dark:text-slate-500 text-sm">
            <p className="font-bold">© {new Date().getFullYear()} نظام الحضور الذكي</p>
            <span className="hidden md:inline">•</span>
            <p className="flex items-center gap-1">
              صمم بذكاء بواسطة <span className="text-blue-500 font-black">AI Studio</span>
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
