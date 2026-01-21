import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useDashboardStore } from '../store/useDashboardStore';
import {
  connectWallet,
  registerBatchOnChain,
  transferBatchOnChain,
  getProvenanceHistory,
  verifyBatchOnChain,
  generateDataHash,
  isMetaMaskInstalled,
  ProvenanceRecord,
} from '../utils/blockchain';
import { generateQRCode, downloadQRCode, parseQRData, BatchQRData } from '../utils/qrcode';

interface DrugBatch {
  batch_id: string;
  drug_name: string;
  manufacturer: string;
  manufacture_date: string;
  expiry_date: string;
  current_owner: string;
  current_owner_role: string;
  blockchain_verified: boolean;
  qr_code: string | null;
  created_at: string;
}

export default function DrugProvenance() {
  const { role } = useDashboardStore();
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [batches, setBatches] = useState<DrugBatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [hasMetaMask, setHasMetaMask] = useState(false);
  
  // Form states for batch registration
  const [batchId, setBatchId] = useState('');
  const [drugName, setDrugName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [manufactureDate, setManufactureDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  
  // Transfer states
  const [transferBatchId, setTransferBatchId] = useState('');
  const [newOwnerAddress, setNewOwnerAddress] = useState('');
  const [newOwnerRole, setNewOwnerRole] = useState('vendor');
  
  // Provenance viewer
  const [viewBatchId, setViewBatchId] = useState('');
  const [provenance, setProvenance] = useState<ProvenanceRecord[]>([]);
  
  // QR Scanner state
  const [scanResult, setScanResult] = useState<string>('');
  const [showScanner, setShowScanner] = useState(false);
  const [scannedBatchInfo, setScannedBatchInfo] = useState<BatchQRData | null>(null);

  useEffect(() => {
    fetchBatches();
    // Check MetaMask safely
    try {
      setHasMetaMask(isMetaMaskInstalled());
    } catch (err) {
      console.error('MetaMask check failed:', err);
      setHasMetaMask(false);
    }
  }, []);

  const fetchBatches = async () => {
    try {
      const { data, error } = await supabase
        .from('drug_batches')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching batches:', error);
        // Don't set error state if table doesn't exist yet
        if (!error.message.includes('relation') && !error.message.includes('does not exist')) {
          setError(`Failed to load batches: ${error.message}`);
        }
      } else {
        setBatches(data || []);
      }
    } catch (err: any) {
      console.error('Unexpected error:', err);
      // Don't crash the page
    }
  };

  const handleConnectWallet = async () => {
    try {
      setLoading(true);
      setError('');
      const address = await connectWallet();
      setWalletAddress(address);
      setSuccess(`Connected: ${address.slice(0, 6)}...${address.slice(-4)}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterBatch = async () => {
    if (!walletAddress) {
      setError('Please connect wallet first');
      return;
    }

    if (!batchId || !drugName || !manufacturer || !manufactureDate || !expiryDate) {
      setError('All fields are required');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Generate data hash
      const dataHash = await generateDataHash({
        batchId,
        drugName,
        manufacturer,
        manufactureDate,
        expiryDate,
      });

      // Register on blockchain
      const txHash = await registerBatchOnChain(batchId, 'manufacturer', dataHash);
      
      // Generate QR code
      const qrData: BatchQRData = {
        batchId,
        drugName,
        manufacturer,
        manufactureDate,
        expiryDate,
      };
      const qrCodeDataURL = await generateQRCode(qrData);

      // Save to Supabase
      const { error: dbError } = await supabase.from('drug_batches').insert({
        batch_id: batchId,
        drug_name: drugName,
        manufacturer,
        manufacture_date: manufactureDate,
        expiry_date: expiryDate,
        current_owner: walletAddress,
        current_owner_role: 'manufacturer',
        blockchain_verified: true,
        qr_code: qrCodeDataURL,
      });

      if (dbError) throw dbError;

      setSuccess(`Batch registered! Tx: ${txHash.slice(0, 10)}...`);
      fetchBatches();
      
      // Reset form
      setBatchId('');
      setDrugName('');
      setManufacturer('');
      setManufactureDate('');
      setExpiryDate('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTransferBatch = async () => {
    if (!walletAddress) {
      setError('Please connect wallet first');
      return;
    }

    if (!transferBatchId || !newOwnerAddress || !newOwnerRole) {
      setError('All fields are required');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Transfer on blockchain
      const txHash = await transferBatchOnChain(transferBatchId, newOwnerAddress, newOwnerRole);

      // Update Supabase
      const { error: dbError } = await supabase
        .from('drug_batches')
        .update({
          current_owner: newOwnerAddress,
          current_owner_role: newOwnerRole,
        })
        .eq('batch_id', transferBatchId);

      if (dbError) throw dbError;

      setSuccess(`Batch transferred! Tx: ${txHash.slice(0, 10)}...`);
      fetchBatches();
      
      setTransferBatchId('');
      setNewOwnerAddress('');
      setNewOwnerRole('vendor');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewProvenance = async () => {
    if (!viewBatchId) {
      setError('Enter batch ID');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const records = await getProvenanceHistory(viewBatchId);
      setProvenance(records);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyBatch = async (batchId: string) => {
    try {
      setLoading(true);
      const result = await verifyBatchOnChain(batchId);
      if (result.exists) {
        setSuccess(`✓ Batch verified! Owner: ${result.owner.slice(0, 6)}...${result.owner.slice(-4)} | Records: ${result.recordCount}`);
      } else {
        setError('Batch not found on blockchain');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleScanQR = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const scanned = e.target.value;
    setScanResult(scanned);
    
    try {
      const data = parseQRData(scanned);
      setScannedBatchInfo(data);
      setBatchId(data.batchId);
      setDrugName(data.drugName);
      setManufacturer(data.manufacturer);
      setManufactureDate(data.manufactureDate);
      setExpiryDate(data.expiryDate);
      setSuccess('QR data parsed successfully!');
      setShowScanner(false);
    } catch (err) {
      // Not valid JSON yet
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Drug Provenance Tracking</h1>
          <p className="text-sm text-gray-500 mt-1">
            Role: <span className="font-semibold text-blue-600">{role ? role.replace('-', ' ').toUpperCase() : 'LOADING'}</span>
          </p>
        </div>
        
        {!hasMetaMask ? (
          <div className="text-red-600 font-medium text-sm">
            ⚠️ MetaMask not detected. <a href="https://metamask.io" target="_blank" rel="noreferrer" className="underline">Install MetaMask</a>
          </div>
        ) : !walletAddress ? (
          <button
            onClick={handleConnectWallet}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Connecting...' : 'Connect Wallet'}
          </button>
        ) : (
          <div className="text-green-600 font-medium">
            ✓ {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex justify-between items-center">
          <span>{success}</span>
          <button onClick={() => setSuccess('')} className="text-green-700 hover:text-green-900">✕</button>
        </div>
      )}

      {/* VENDOR/MANUFACTURER - Register Batches */}
      {role === 'vendor' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Register New Batch */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Register New Batch</h2>
            
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Batch ID (e.g., BATCH-2024-001)"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Drug Name"
                value={drugName}
                onChange={(e) => setDrugName(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Manufacturer"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg"
              />
              <input
                type="date"
                placeholder="Manufacture Date"
                value={manufactureDate}
                onChange={(e) => setManufactureDate(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg"
              />
              <input
                type="date"
                placeholder="Expiry Date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg"
              />

              <button
                onClick={handleRegisterBatch}
                disabled={loading || !walletAddress}
                className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
              >
                {loading ? 'Processing...' : 'Register on Blockchain'}
              </button>
            </div>
          </div>

          {/* Scan QR to Auto-fill */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Scan QR Code</h2>
            
            <div className="space-y-4">
              <button
                onClick={() => setShowScanner(!showScanner)}
                className="w-full py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
              >
                {showScanner ? 'Close Scanner' : 'Open QR Scanner'}
              </button>

              {showScanner && (
                <div className="border-2 border-dashed border-purple-300 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-3">Paste or scan QR code data below:</p>
                  <textarea
                    placeholder="Paste QR scan result here..."
                    value={scanResult}
                    onChange={handleScanQR}
                    rows={4}
                    className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              )}

              {scannedBatchInfo && (
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <p className="font-medium text-green-900 mb-2">✓ QR Scanned Successfully</p>
                  <div className="text-sm text-green-800 space-y-1">
                    <p><span className="font-medium">Batch ID:</span> {scannedBatchInfo.batchId}</p>
                    <p><span className="font-medium">Drug:</span> {scannedBatchInfo.drugName}</p>
                    <p><span className="font-medium">Manufacturer:</span> {scannedBatchInfo.manufacturer}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HOSPITAL - Scan & Verify */}
      {role === 'hospital-admin' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Scan Medicine QR */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">📱 Scan Medicine QR</h2>
            <p className="text-sm text-gray-600 mb-4">Scan the QR code on the medicine packaging to verify authenticity</p>
            
            <div className="space-y-4">
              <button
                onClick={() => setShowScanner(!showScanner)}
                className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium text-lg"
              >
                {showScanner ? '✕ Close Scanner' : '📸 Scan QR Code'}
              </button>

              {showScanner && (
                <div className="border-2 border-dashed border-green-300 p-4 rounded-lg bg-green-50">
                  <p className="text-sm text-gray-600 mb-3 font-medium">Paste scanned QR data:</p>
                  <textarea
                    placeholder="Scan or paste QR code result here..."
                    value={scanResult}
                    onChange={handleScanQR}
                    rows={5}
                    className="w-full p-2 border border-gray-300 rounded-lg text-sm font-mono"
                    autoFocus
                  />
                  <p className="text-xs text-gray-500 mt-2">Tip: Use your mobile phone camera with QR reader app</p>
                </div>
              )}

              {scannedBatchInfo && (
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="font-medium text-blue-900 mb-3">✓ Medicine Details</p>
                  <div className="text-sm text-blue-800 space-y-1 bg-white p-3 rounded">
                    <p><span className="font-medium">Batch ID:</span> {scannedBatchInfo.batchId}</p>
                    <p><span className="font-medium">Drug Name:</span> {scannedBatchInfo.drugName}</p>
                    <p><span className="font-medium">Manufacturer:</span> {scannedBatchInfo.manufacturer}</p>
                    <p><span className="font-medium">Mfg Date:</span> {scannedBatchInfo.manufactureDate}</p>
                    <p><span className="font-medium">Expiry Date:</span> {scannedBatchInfo.expiryDate}</p>
                  </div>
                  <button
                    onClick={() => {
                      setViewBatchId(scannedBatchInfo.batchId);
                      handleViewProvenance();
                    }}
                    className="w-full mt-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                  >
                    View Full Provenance
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Verify Batch */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">🔍 Verify Authenticity</h2>
            
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Enter Batch ID"
                value={viewBatchId}
                onChange={(e) => setViewBatchId(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-lg"
              />
              <button
                onClick={() => handleVerifyBatch(viewBatchId)}
                disabled={loading || !viewBatchId}
                className="w-full py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
              >
                {loading ? 'Verifying...' : 'Verify on Blockchain'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BLOCKCHAIN INSPECTOR - Audit & Verify All */}
      {role === 'central-authority' && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">🔍 Blockchain Audit & Verification</h2>
          <p className="text-sm text-gray-600 mb-4">Verify any batch authenticity on the blockchain</p>
          
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter Batch ID to verify"
              value={viewBatchId}
              onChange={(e) => setViewBatchId(e.target.value)}
              className="flex-1 p-2 border border-gray-300 rounded-lg"
            />
            <button
              onClick={() => handleVerifyBatch(viewBatchId)}
              disabled={loading || !viewBatchId}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
            >
              {loading ? 'Verifying...' : 'Verify'}
            </button>
            <button
              onClick={handleViewProvenance}
              disabled={loading || !viewBatchId}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 font-medium"
            >
              {loading ? 'Loading...' : 'View History'}
            </button>
          </div>
        </div>
      )}

      {/* Transfer Batch (Vendor Only) */}
      {role === 'vendor' && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Transfer Batch Ownership</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Batch ID"
              value={transferBatchId}
              onChange={(e) => setTransferBatchId(e.target.value)}
              className="p-2 border border-gray-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="New Owner Wallet Address (0x...)"
              value={newOwnerAddress}
              onChange={(e) => setNewOwnerAddress(e.target.value)}
              className="p-2 border border-gray-300 rounded-lg"
            />
            <select
              value={newOwnerRole}
              onChange={(e) => setNewOwnerRole(e.target.value)}
              className="p-2 border border-gray-300 rounded-lg"
            >
              <option value="hospital">Hospital</option>
              <option value="distributor">Distributor</option>
              <option value="vendor">Vendor</option>
            </select>
            <button
              onClick={handleTransferBatch}
              disabled={loading || !walletAddress}
              className="md:col-span-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 font-medium"
            >
              {loading ? 'Processing...' : 'Transfer Ownership'}
            </button>
          </div>
        </div>
      )}

      {/* View Provenance History */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">View Provenance History</h2>
        
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Enter Batch ID"
            value={viewBatchId}
            onChange={(e) => setViewBatchId(e.target.value)}
            className="flex-1 p-2 border border-gray-300 rounded-lg"
          />
          <button
            onClick={handleViewProvenance}
            disabled={loading}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'View History'}
          </button>
        </div>

        {provenance.length > 0 && (
          <div className="mt-6 space-y-4">
            {provenance.map((record, index) => (
              <div key={index} className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{record.ownerRole.toUpperCase()}</div>
                  <div className="text-sm text-gray-600">
                    Owner: {record.owner.slice(0, 10)}...{record.owner.slice(-8)}
                  </div>
                  <div className="text-sm text-gray-500">
                    {new Date(record.timestamp * 1000).toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    Hash: {record.dataHash.slice(0, 20)}...
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Registered Batches Table */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">Registered Batches</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Drug Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Manufacturer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current Owner</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {batches && batches.length > 0 ? (
                batches.map((batch) => (
                  <tr key={batch.batch_id}>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{batch.batch_id}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{batch.drug_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{batch.manufacturer}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {batch.current_owner.slice(0, 6)}...{batch.current_owner.slice(-4)}
                      <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {batch.current_owner_role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {batch.blockchain_verified ? (
                        <span className="text-green-600 font-medium">✓ Verified</span>
                      ) : (
                        <span className="text-gray-400">Not Verified</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm space-x-2">
                      <button
                        onClick={() => handleVerifyBatch(batch.batch_id)}
                        className="text-blue-600 hover:underline"
                      >
                        Verify
                      </button>
                      {batch.qr_code && (
                        <button
                          onClick={() => downloadQRCode(batch.qr_code!, batch.batch_id)}
                          className="text-purple-600 hover:underline"
                        >
                          QR
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    <div className="text-lg font-medium">No batches registered yet</div>
                    <div className="text-sm">Register a new batch using the form above to get started</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
