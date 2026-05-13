const express = require('express');
const app = express();
const port = 3000;

const db = require('./firebase');
app.use(express.json());


//Ver todos los productos
app.get('/productos', async (req, res) => {
    const snapshot = await db.collection('Productos').get();
    const productos = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
    res.json(productos);
})
app.get('/', (req, res) => {
    res.send('!Servidor Node.js funcionando');
});


//Ver un producto
app.get('/productos/:id', async (req, res) => {
    try {
        const id = req.params.id
        const doc = await db.collection('Productos').doc(id).get();
        if(!doc.exists) {
            return res.status(404).json({message : 'Producto no encontrado'});
        }
        res.json ({
            id: doc.id,
            ...doc.data()
        });
        } catch (error) {
            console.error('Error al obtener producto:', error);
            res.status(500).json({message: 'Error al obtener producto'});
        }
});


//Agregar producto
app.post('/productos', async (req, res) => {
    try {
        const {nombre, precio, categoria, stock } = req.body;
        const docRef = await db.collection('Productos').add({
            nombre,
            precio,
            categoria,
            stock,
            fecha: new Date()
        });
        res.json({
            message: 'Producto agregado exitosamente',
            id: docRef.id
        });
    }
    catch (error) {
        console.error('Error al agregar producto:', error);
        res.status(500).json({message: 'Error al egregar producto'});
    }
});


//Actualizar campos de un producto
app.patch('/productos/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const doc = await db.collection('Productos').doc(id).get();
        if (!doc.exists) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }
        const { nombre, precio, categoria, stock } = req.body;
        const cambios = {};
        if (nombre    !== undefined) cambios.nombre    = nombre;
        if (precio    !== undefined) cambios.precio    = precio;
        if (categoria !== undefined) cambios.categoria = categoria;
        if (stock     !== undefined) cambios.stock     = stock;

        await db.collection('Productos').doc(id).update(cambios);
        res.json({
            message: 'Producto actualizado exitosamente',
            id,
            cambios
        });
    } catch (error) {
        console.error('Error al actualizar producto:', error);
        res.status(500).json({ message: 'Error al actualizar producto' });
    }
});


//Eliminar producto
app.delete('/productos/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const docRef = db.collection('Productos').doc(id);
        const doc = await docRef.get();
        if (!doc.exists) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }
        const ventasProductos = await db.collection('VentasProductos')
            .where('IDproducto', '==', id)
            .get();

        if (!ventasProductos.empty) {
            return res.status(400).json({ 
                message: 'No se puede eliminar, el producto está en una venta' 
            });
        }
        await docRef.delete();
        res.json({
            message: 'Producto eliminado exitosamente'
        });
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        res.status(500).json({
            message: 'Error al eliminar producto'
        });
    }
});


//Ver ventas de un producto
app.get('/productos/:id/ventas', async (req, res) => {
    try {
        const id = req.params.id;
        const doc = await db.collection('Productos').doc(id).get();
        if (!doc.exists)
            return res.status(404).json({ message: 'Producto no encontrado' });

        const snapshot = await db.collection('VentasProductos')
            .where('IDproducto', '==', id)
            .get();

        const relaciones = snapshot.docs.map((doc) => ({
            IDventa: doc.data().IDventa,
            cantidad: doc.data().cantidad
        }));

        const ventas = await Promise.all(
            relaciones.map(async (relacion) => {                                      
                const ventaDoc = await db.collection('Ventas').doc(relacion.IDventa).get(); 
                if (!ventaDoc.exists) return null;

                return {
                    id: ventaDoc.id,
                    ...ventaDoc.data(),
                    cantidad: relacion.cantidad
                };
            }));
        res.json({
            producto: { id: doc.id, ...doc.data() },
            ventas
        });
    } catch (error) {
        console.error('Error al obtener las ventas del producto', error);
        res.status(500).json({ message: 'Error al obtener las ventas del producto' });
    }
});


//Ver todas las ventas
app.get('/ventas', async (req, res) => {
    const snapshot = await db.collection('Ventas').get();
    const ventas = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
    res.json(ventas);
});


//Ver una venta
app.get('/ventas/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const doc = await db.collection('Ventas').doc(id).get();
        if(!doc.exists) {
            return res.status(404).json({message : 'Venta no encontrada'});
        }
        res.json ({
            id: doc.id,
            ...doc.data()
        });
        } catch (error) {
            console.error('Error al obtener venta:', error);
            res.status(500).json({message: 'Error al obtener venta'});
        }
});


//Agregar venta
app.post('/ventas', async (req, res) => {
    try {
        const docRef = await db.collection('Ventas').add({
            fecha: new Date()
        });
        res.json({
            message: 'Venta agregada exitosamente',
            id: docRef.id
        });
    }
    catch (error) {
        console.error('Error al agregar venta:', error);
        res.status(500).json({message: 'Error al agregar venta'});
    }
});


//Eliminar venta
app.delete('/ventas/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const docRef = db.collection('Ventas').doc(id);
        const doc = await docRef.get();
        if (!doc.exists) {
            return res.status(404).json({
                message: 'Venta no encontrada'
            });
        }
        const ventasProductos = await db.collection('VentasProductos')
            .where('IDventa', '==', id)
            .get();

        if (!ventasProductos.empty) {
            return res.status(400).json({ 
                message: 'No se puede eliminar, la venta contiene productos' 
            });
        }
        await docRef.delete();
        res.json({
            message: 'Venta eliminada exitosamente'
        });
    } catch (error) {
        console.error('Error al eliminar venta:', error);
        res.status(500).json({
            message: 'Error al eliminar venta'
        });
    }
});


//Ver productos de una venta
app.get('/ventas/:id/productos', async (req, res) => {
    try {
        const id = req.params.id;
        const doc = await db.collection('Ventas').doc(id).get();
        if (!doc.exists)
            return res.status(404).json({ message: 'Venta no encontrada' });

        const snapshot = await db.collection('VentasProductos')
            .where('IDventa', '==', id)
            .get();

        const relaciones = snapshot.docs.map((doc) => ({
            IDproducto: doc.data().IDproducto,
            cantidad: doc.data().cantidad
        }));

        const productos = await Promise.all(
            relaciones.map(async (relacion) => {                                      
                const productoDoc = await db.collection('Productos').doc(relacion.IDproducto).get(); 
                if (!productoDoc.exists) return null;

                return {
                    id: productoDoc.id,
                    ...productoDoc.data(),
                    cantidad: relacion.cantidad
                };
            }));
        res.json({
            venta: { id: doc.id, ...doc.data() },
            productos
        });
    } catch (error) {
        console.error('Error al obtener los productos de la venta', error);
        res.status(500).json({ message: 'Error al obtener los productos de la venta' });
    }
});


//Agregar una relacion venta con producto
app.post('/ventasproductos', async (req, res) => {
    try {
        const {IDventa, IDproducto, cantidad } = req.body;

        const ventaDoc = await db.collection('Ventas').doc(IDventa).get();
        if (!ventaDoc.exists)
            return res.status(404).json({ message: 'Venta no encontrada' });

        const productoDoc = await db.collection('Productos').doc(IDproducto).get();
        
        if (!productoDoc.exists)
            return res.status(404).json({ message: 'Producto no encontrado' });

        const docRef = db.collection('VentasProductos').add({
            IDventa,
            IDproducto,
            cantidad
            });
        res.json({ 
            message: 'Producto agregado a la venta',
            id : docRef.id
        });
    } catch (error) {
        console.error('Error al agregar producto:', error);
        res.status(500).json({ message: 'Error al agregar producto a la venta' });
    }
});


//Ver todas las relaciones de ventas con productos
app.get('/ventasproductos', async (req, res) => {
    const snapshot = await db.collection('VentasProductos').get();
    const ventasproductos = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
    res.json(ventasproductos);
});


//Eliminar una relacion venta con producto
app.delete('/ventasproductos/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const docRef = db.collection('VentasProductos').doc(id);
        const doc = await docRef.get();
        if (!doc.exists) {
            return res.status(404).json({
                message: 'Ventaproducto no encontrada'
            });
        }
        await docRef.delete();
        res.json({
            message: 'Ventaproducto eliminada exitosamente'
        });
    } catch (error) {
        console.error('Error al eliminar ventaproducto:', error);
        res.status(500).json({
            message: 'Error al eliminar ventaproducto'
        });
    }
});


app.get('/', (req, res) => {
    res.send('!Servidor Node.js funcionando');
});

app.listen(port, () => {
    console.log(`Servidor escuchando en http://localhost:${port}`);
});