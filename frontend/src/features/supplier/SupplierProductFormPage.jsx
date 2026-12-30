import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import PageState from '../../components/ui/PageState.jsx';
import useLoader from '../../utils/useLoader.js';
import StockPanel from '../admin/StockPanel.jsx';
import useAuth from '../auth/useAuth.js';
import ProductForm from '../catalogue/ProductForm.jsx';
import { listSupplierProducts, saveProduct } from '../catalogue/productManagementService.js';
import './SupplierPages.css';

// Proposition d'un produit (/fournisseur/produits/nouveau, F29) et modification d'un de SES produits (F30).
// Le produit est cherché parmi les produits de CE fournisseur : l'identifiant d'un produit d'un autre donne « introuvable ».
export default function SupplierProductFormPage() {
  const { productId } = useParams();
  const isNew = !productId;
  const { user } = useAuth();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    const { products, categories } = await listSupplierProducts();
    return { categories, product: isNew ? {} : (products.find((candidate) => candidate.id === Number(productId)) ?? null) };
  }, [isNew, productId]);
  const { status, data, reload } = useLoader(load);

  async function handleSubmit(values) {
    await saveProduct(productId, values, user.role);
    navigate('/fournisseur/produits');
  }

  return (
    <div>
      <PageHeader title={isNew ? 'Proposer un produit' : 'Modifier mon produit'} />
      {isNew ? (
        <p className="muted supplier-note">Votre proposition sera examinée par un administrateur GSB avant d’apparaître au catalogue.</p>
      ) : (
        <p className="muted supplier-note">
          Une modification du nom, de la description, du prix, de la catégorie ou de l’image remet le produit en attente de validation.
          Le stock se met à jour plus bas, sans nouvelle validation.
        </p>
      )}
      <PageState status={status} isEmpty={status === 'success' && !data.product} emptyText="Produit introuvable." onRetry={reload}>
        {data?.product && (
          <>
            <ProductForm
              key={productId || 'new'}
              initial={data.product}
              categories={data.categories}
              showStock={isNew}
              requireImage={isNew}
              onSubmit={handleSubmit}
              cancelTo="/fournisseur/produits"
              submitLabel={isNew ? 'Envoyer la proposition' : 'Enregistrer'}
            />
            {!isNew && <StockPanel product={data.product} onChanged={reload} />}
          </>
        )}
      </PageState>
    </div>
  );
}
