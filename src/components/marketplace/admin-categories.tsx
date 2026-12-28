"use client";

import { FormEvent, useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceCategory } from "@/lib/marketplace-types";

type CategoryDraft = {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
};

const emptyDraft: CategoryDraft = { name: "", description: "", image: "", isActive: true };

export function AdminCategories() {
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [draft, setDraft] = useState<CategoryDraft>(emptyDraft);
  const [editingId, setEditingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ categories: MarketplaceCategory[] }>("/categories/admin")
      .then((result) => {
        if (active) {
          setCategories(result.categories);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Categories could not be loaded.");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  function refreshCategories() {
    setError("");
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  function startEditing(category: MarketplaceCategory) {
    setEditingId(category.id);
    setDraft({
      name: category.name,
      description: category.description,
      image: category.image ?? "",
      isActive: category.isActive,
    });
  }

  function resetForm() {
    setEditingId("");
    setDraft(emptyDraft);
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSaving(true);
    const wasEditing = Boolean(editingId);
    const body = JSON.stringify({
      name: draft.name.trim(),
      description: draft.description.trim(),
      image: draft.image.trim(),
      ...(editingId ? { isActive: draft.isActive } : {}),
    });
    try {
      if (editingId) {
        await authenticatedApiRequest(`/categories/${editingId}`, { method: "PATCH", body });
      } else {
        await authenticatedApiRequest("/categories", { method: "POST", body });
      }
      resetForm();
      setNotice(wasEditing ? "Category updated." : "Category created.");
      refreshCategories();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The category could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(category: MarketplaceCategory) {
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/categories/${category.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !category.isActive }),
      });
      setNotice(`${category.name} is now ${category.isActive ? "hidden" : "visible"}.`);
      refreshCategories();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The category status could not be changed.");
    }
  }

  async function deleteCategory(category: MarketplaceCategory) {
    if (!window.confirm(`Delete the "${category.name}" category?`)) {
      return;
    }
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest<void>(`/categories/${category.id}`, { method: "DELETE" });
      setNotice("Category deleted.");
      refreshCategories();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The category could not be deleted.");
    }
  }

  return (
    <section className="market-admin-manager">
      <div className="market-manager-heading">
        <div>
          <p className="eyebrow">Marketplace organization</p>
          <h2>Manage categories</h2>
        </div>
      </div>
      {error ? (
        <div className="market-message market-message-error" role="alert">
          <span>{error}</span>
          {categories.length === 0 ? <button className="market-action" onClick={refreshCategories} type="button">Try again</button> : null}
        </div>
      ) : null}
      {notice ? <div className="phase7-toast" role="status">{notice}</div> : null}
      <form className="market-form market-category-form" onSubmit={saveCategory}>
        <h3>{editingId ? "Edit category" : "Add a category"}</h3>
        <div className="market-form-grid">
          <label className="market-field" htmlFor="category-name">
            <span>Name</span>
            <input id="category-name" maxLength={80} minLength={2} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required value={draft.name} />
          </label>
          <label className="market-field" htmlFor="category-image">
            <span>Image URL (optional)</span>
            <input id="category-image" maxLength={500} onChange={(event) => setDraft({ ...draft, image: event.target.value })} type="url" value={draft.image} />
          </label>
        </div>
        <label className="market-field" htmlFor="category-description">
          <span>Description</span>
          <textarea id="category-description" maxLength={500} minLength={3} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required rows={3} value={draft.description} />
        </label>
        {editingId ? (
          <label className="market-checkbox" htmlFor="category-active">
            <input checked={draft.isActive} id="category-active" onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })} type="checkbox" />
            <span>Visible to the public</span>
          </label>
        ) : null}
        <div className="market-management-actions">
          <button className="market-action market-action-primary" disabled={isSaving} type="submit">{isSaving ? "Saving…" : editingId ? "Save category" : "Create category"}</button>
          {editingId ? <button className="market-action" onClick={resetForm} type="button">Cancel</button> : null}
        </div>
      </form>

      {isLoading ? (
        <div aria-label="Loading categories" className="market-category-grid">
          {Array.from({ length: 4 }, (_, index) => <div aria-hidden="true" className="market-category-skeleton" key={index} />)}
        </div>
      ) : categories.length ? (
        <div className="market-management-list">
          {categories.map((category) => (
            <article className="market-management-card" key={category.id}>
              <div className="market-management-copy">
                <span className={`market-status ${category.isActive ? "market-status-approved" : "market-status-rejected"}`}>{category.isActive ? "Public" : "Hidden"}</span>
                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </div>
              <div className="market-management-actions">
                <button className="market-action" onClick={() => startEditing(category)} type="button">Edit</button>
                <button className="market-action" onClick={() => void toggleActive(category)} type="button">{category.isActive ? "Hide" : "Show"}</button>
                <button className="market-action market-action-danger" onClick={() => void deleteCategory(category)} type="button">Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : error ? null : (
        <div className="inventory-empty">
          <p className="empty-title">No categories have been created.</p>
          <p className="empty-copy">Add the first category above to let approved sellers categorize listings.</p>
        </div>
      )}
    </section>
  );
}
