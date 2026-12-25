import React from 'react';
import staticComparison from '../../before-after-static.json';

export const BeforeAfterTab: React.FC = () => (
  <section className="max-w-4xl mx-auto space-y-6" aria-label="صور قبل وبعد المنشورة">
    <h3 className="font-black text-xl text-white">صور قبل وبعد المنشورة</h3>
    <p className="text-slate-300">
      هذا القسم يعرض الصورتين الثابتتين المنشورتين مع الموقع. تغييرهما يحتاج تحديث ملفات الموقع وإعادة النشر.
    </p>
    <div className="grid sm:grid-cols-2 gap-6">
      <figure>
        <img src={staticComparison.beforeImage} alt="قبل العمل" className="rounded-2xl w-full" />
        <figcaption className="mt-2 text-white">قبل العمل</figcaption>
      </figure>
      <figure>
        <img src={staticComparison.afterImage} alt="بعد التركيب" className="rounded-2xl w-full" />
        <figcaption className="mt-2 text-white">بعد التركيب</figcaption>
      </figure>
    </div>
  </section>
);
