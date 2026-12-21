import { Redirect } from 'expo-router';

/**
 * Alt menüdeki "Sepetim" sekmesi. Sekmeye dokunmak sepet sayfasını (/cart) açar (bkz. (tabs)/_layout);
 * bu dosya yalnızca /sepet adresine doğrudan gelinirse yönlendirir.
 */
export default function CartTab() {
  return <Redirect href="/cart" />;
}
