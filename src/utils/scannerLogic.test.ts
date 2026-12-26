import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeedData,
  filterItems,
  formatDocumentTemplateName,
  getFolderBreadcrumbs,
  getFolderItemCount,
  nextUniqueFolderName,
  sortDocuments,
  sortFolders,
} from './scannerLogic';

test('formatDocumentTemplateName replaces date and time placeholders', () => {
  const fixedDate = new Date(2026, 11, 25, 9, 5, 7);
  const formatted = formatDocumentTemplateName('Scan_{date}_{time}', fixedDate);
  assert.equal(formatted, 'Scan_2026-12-25_090507');
});

test('getFolderItemCount counts non-trashed documents including nested folders', () => {
  const seed = createSeedData();
  const countInvoices = getFolderItemCount('folder-invoices', seed.documents, seed.folders);
  assert.equal(countInvoices, 2);

  // Add a subfolder and a doc inside it
  const subFolder = {
    id: 'folder-sub',
    name: 'Tax',
    parentId: 'folder-invoices',
    createdAt: '2026-12-25T00:00:00.000Z',
    updatedAt: '2026-12-25T00:00:00.000Z',
    tags: [],
    isFavourite: false,
  };
  const extraDoc = {
    ...seed.documents[0],
    id: 'doc-sub-1',
    folderId: 'folder-sub',
    isTrashed: false,
  };
  const trashedDoc = {
    ...seed.documents[0],
    id: 'doc-trashed-1',
    folderId: 'folder-invoices',
    isTrashed: true,
  };

  const total = getFolderItemCount(
    'folder-invoices',
    [...seed.documents, extraDoc, trashedDoc],
    [...seed.folders, subFolder]
  );
  assert.equal(total, 3);
});

test('filterItems respects tag filtering, favourites, search, and trash', () => {
  const seed = createSeedData();

  const idCardResult = filterItems({
    folders: seed.folders,
    documents: seed.documents,
    activeTag: 'ID Card',
    searchQuery: '',
    currentFolderId: null,
    section: 'all',
  });
  assert.equal(idCardResult.folders.length, 1);
  assert.equal(idCardResult.folders[0].id, 'folder-ids');
  assert.equal(idCardResult.documents.length, 1);
  assert.equal(idCardResult.documents[0].id, 'doc-id-01');

  const searchResult = filterItems({
    folders: seed.folders,
    documents: seed.documents,
    activeTag: 'All docs',
    searchQuery: 'eliza',
    currentFolderId: null,
    section: 'all',
  });
  assert.equal(searchResult.folders.length, 0);
  assert.equal(searchResult.documents.length, 1);
  assert.equal(searchResult.documents[0].id, 'doc-bizcard-01');

  const favResult = filterItems({
    folders: seed.folders,
    documents: seed.documents,
    activeTag: 'All docs',
    searchQuery: '',
    currentFolderId: null,
    section: 'favourite',
  });
  assert.equal(favResult.folders.length, 2);
  assert.equal(favResult.documents.length, 3);
});

test('sortFolders and sortDocuments order items accurately', () => {
  const seed = createSeedData();
  const byName = sortFolders(seed.folders, seed.documents, 'name_asc');
  assert.deepEqual(
    byName.map((f) => f.name),
    ['Identity Documents', 'Receipts & Invoices', 'University Notes']
  );

  const byCount = sortFolders(seed.folders, seed.documents, 'count_desc');
  assert.equal(byCount[0].id, 'folder-invoices');

  const docsByName = sortDocuments(seed.documents, 'name_asc');
  assert.equal(docsByName[0].id, 'doc-invoice-02');
});

test('getFolderBreadcrumbs returns ordered ancestry trail', () => {
  const folders = [
    { id: 'root', name: 'Work', parentId: null, createdAt: '', updatedAt: '', tags: [], isFavourite: false },
    { id: 'child', name: '2026', parentId: 'root', createdAt: '', updatedAt: '', tags: [], isFavourite: false },
    { id: 'grand', name: 'Q4', parentId: 'child', createdAt: '', updatedAt: '', tags: [], isFavourite: false },
  ];
  const trail = getFolderBreadcrumbs('grand', folders);
  assert.deepEqual(trail.map((f) => f.name), ['Work', '2026', 'Q4']);
});

test('nextUniqueFolderName avoids duplicate active folder names', () => {
  const seed = createSeedData();
  assert.equal(nextUniqueFolderName('Receipts & Invoices', seed.folders), 'Receipts & Invoices (2)');
  assert.equal(nextUniqueFolderName('Taxes', seed.folders), 'Taxes');
});
