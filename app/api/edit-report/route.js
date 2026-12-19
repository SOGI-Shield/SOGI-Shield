import { NextResponse } from 'next/server';
import { getDocument, updateDocumentFields } from '@/lib/edgeFirebase';
import { invalidateTrackCache } from '@/lib/trackCache';

export const runtime = 'edge';

const TRACKING_CODE_REGEX = /^[A-Za-z0-9_-]{5,64}$/;
const ALLOWED_STATUSES = new Set(['PUBLIC_VERIFIED', 'HEATMAP_AGGREGATED', 'ACTION_IGNORED']);

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, message: 'Invalid JSON request payload' }, { status: 400 });
    }

    const { trackingCode, confirmTrackingCode, updates } = body || {};

    if (!trackingCode || typeof trackingCode !== 'string') {
      return NextResponse.json({ success: false, message: 'Missing tracking code' }, { status: 400 });
    }

    if (!confirmTrackingCode || typeof confirmTrackingCode !== 'string') {
      return NextResponse.json({ success: false, message: 'Please confirm your tracking code to edit this report.' }, { status: 400 });
    }

    const trimmedCode = trackingCode.trim();
    const trimmedConfirm = confirmTrackingCode.trim();

    if (!TRACKING_CODE_REGEX.test(trimmedCode) || !TRACKING_CODE_REGEX.test(trimmedConfirm)) {
      return NextResponse.json({ success: false, message: 'Invalid tracking code format' }, { status: 400 });
    }

    // 2FA verification: user must re-enter the exact tracking code
    if (trimmedCode.toUpperCase() !== trimmedConfirm.toUpperCase()) {
      return NextResponse.json(
        { success: false, message: 'Verification failed: tracking code does not match.' },
        { status: 403 }
      );
    }

    if (!updates || typeof updates !== 'object') {
      return NextResponse.json({ success: false, message: 'Missing report update data.' }, { status: 400 });
    }

    // Sanitize and clamp fields to match firestore.rules schema constraints
    const country = typeof updates.country === 'string' ? updates.country.trim().slice(0, 100) : '';
    const region = typeof updates.region === 'string' ? updates.region.trim().slice(0, 100) : '';
    const category = typeof updates.category === 'string' ? updates.category.trim().slice(0, 100) : '';

    if (!country || !region || !category) {
      return NextResponse.json(
        { success: false, message: 'Country, region, and category are required.' },
        { status: 400 }
      );
    }

    const cData = typeof updates.c_data === 'string' ? updates.c_data : '';
    if (!cData || cData.length > 100000) {
      return NextResponse.json(
        { success: false, message: 'Compressed report data is missing or exceeds size limit.' },
        { status: 400 }
      );
    }

    const sanitizedFields = {
      country,
      region,
      category,
      facilityName: updates.facilityName ? String(updates.facilityName).trim().slice(0, 200) : null,
      reportedToAuthorities: Boolean(updates.reportedToAuthorities),
      c_data: cData,
    };

    if (updates.status !== undefined) {
      if (typeof updates.status !== 'string' || !ALLOWED_STATUSES.has(updates.status)) {
        return NextResponse.json(
          { success: false, message: 'Invalid case status.' },
          { status: 400 }
        );
      }
      sanitizedFields.status = updates.status;
    }

    if (process.env.NEXT_PUBLIC_USE_MOCK === 'true') {
      invalidateTrackCache(trimmedCode);
      return NextResponse.json({ success: true });
    }

    // 1. Authenticate the request by verifying the secret document
    const secretDoc = await getDocument('report_secrets', trimmedCode);

    if (!secretDoc || !secretDoc.reportId) {
      return NextResponse.json({ success: false, message: 'Invalid tracking code' }, { status: 403 });
    }

    const reportId = secretDoc.reportId;
    if (typeof reportId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(reportId)) {
      return NextResponse.json({ success: false, message: 'Malformed report reference' }, { status: 500 });
    }

    // 2. Patch only the allowed fields on the report document
    await updateDocumentFields('reports', reportId, sanitizedFields);
    invalidateTrackCache(trimmedCode);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error editing report:', error);
    return NextResponse.json({ success: false, message: 'Server error while saving edits.' }, { status: 500 });
  }
}
