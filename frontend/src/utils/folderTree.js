export function findFolderById(nodes, folderId) {
  for (const node of nodes) {
    if (node.id === folderId) return node;
    if (node.children?.length) {
      const found = findFolderById(node.children, folderId);
      if (found) return found;
    }
  }
  return null;
}

export function findFolderPath(nodes, folderId, path = []) {
  for (const node of nodes) {
    const nextPath = [...path, node];
    if (node.id === folderId) return nextPath;
    if (node.children?.length) {
      const found = findFolderPath(node.children, folderId, nextPath);
      if (found) return found;
    }
  }
  return null;
}

export function getChildFolders(tree, folderId) {
  if (!folderId) return tree;
  const folder = findFolderById(tree, folderId);
  return folder?.children || [];
}

export function flattenTree(nodes, result = []) {
  for (const node of nodes) {
    result.push({ id: node.id, name: node.name, parent_id: node.parent_id });
    if (node.children?.length) flattenTree(node.children, result);
  }
  return result;
}
