import {Router} from 'express';
import {register, getList, update, activate, deactivate, restorePassword} from '../controllers/accounts.controller.js'
import {validateRole} from '../middleware/validateRole.js'

const router = Router();

router.post('/', validateRole('admin'), register);
router.get('/list', getList);
router.put('/:id', update);
router.put('/:id/activate', activate);
router.put('/:id/deactivate', deactivate);
router.post('/restore-password', restorePassword);

export default router;



