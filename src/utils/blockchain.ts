import { ethers } from 'ethers';

// Contract ABI (generated after deploying the smart contract)
const CONTRACT_ABI = [
  "function registerBatch(string batchId, string ownerRole, string dataHash) public",
  "function transferBatch(string batchId, address newOwner, string newOwnerRole) public",
  "function getProvenance(string batchId) public view returns (tuple(string batchId, address owner, string ownerRole, uint256 timestamp, string dataHash)[])",
  "function verifyBatch(string batchId) public view returns (bool exists, address owner, uint256 recordCount)",
  "event BatchRegistered(string indexed batchId, address indexed owner, string ownerRole, string dataHash, uint256 timestamp)",
  "event BatchTransferred(string indexed batchId, address indexed from, address indexed to, string newOwnerRole, uint256 timestamp)"
];

// IMPORTANT: Deploy contract and paste address here
const CONTRACT_ADDRESS = '0x0000000000000000000000000000000000000000'; // UPDATE AFTER DEPLOYMENT

// Polygon Mumbai testnet (free for hackathons)
const NETWORK = {
  chainId: 80001,
  name: 'Polygon Mumbai',
  rpcUrl: 'https://rpc-mumbai.maticvigil.com',
};

export interface ProvenanceRecord {
  batchId: string;
  owner: string;
  ownerRole: string;
  timestamp: number;
  dataHash: string;
}

/**
 * Check if MetaMask is installed
 */
export const isMetaMaskInstalled = (): boolean => {
  return typeof window !== 'undefined' && typeof (window as any).ethereum !== 'undefined';
};

/**
 * Connect to MetaMask wallet
 */
export const connectWallet = async (): Promise<string> => {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask not installed. Please install MetaMask extension.');
  }

  try {
    const provider = new ethers.BrowserProvider((window as any).ethereum);
    const accounts = await provider.send('eth_requestAccounts', []);
    
    // Check if connected to correct network
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== NETWORK.chainId) {
      await switchToMumbai();
    }

    return accounts[0];
  } catch (error: any) {
    throw new Error(`Failed to connect wallet: ${error.message}`);
  }
};

/**
 * Switch to Polygon Mumbai network
 */
const switchToMumbai = async () => {
  try {
    await (window as any).ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: `0x${NETWORK.chainId.toString(16)}` }],
    });
  } catch (error: any) {
    // Network not added, add it
    if (error.code === 4902) {
      await (window as any).ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: `0x${NETWORK.chainId.toString(16)}`,
          chainName: NETWORK.name,
          nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
          rpcUrls: [NETWORK.rpcUrl],
          blockExplorerUrls: ['https://mumbai.polygonscan.com/'],
        }],
      });
    } else {
      throw error;
    }
  }
};

/**
 * Get contract instance
 */
const getContract = async (withSigner = false) => {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask not installed');
  }

  const provider = new ethers.BrowserProvider((window as any).ethereum);
  
  if (withSigner) {
    const signer = await provider.getSigner();
    return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
  }
  
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
};

/**
 * Register a new drug batch on blockchain
 */
export const registerBatchOnChain = async (
  batchId: string,
  ownerRole: string,
  dataHash: string
): Promise<string> => {
  try {
    const contract = await getContract(true);
    const tx = await contract.registerBatch(batchId, ownerRole, dataHash);
    await tx.wait();
    return tx.hash;
  } catch (error: any) {
    console.error('Blockchain registration error:', error);
    throw new Error(`Failed to register on blockchain: ${error.message}`);
  }
};

/**
 * Transfer batch ownership on blockchain
 */
export const transferBatchOnChain = async (
  batchId: string,
  newOwnerAddress: string,
  newOwnerRole: string
): Promise<string> => {
  try {
    const contract = await getContract(true);
    const tx = await contract.transferBatch(batchId, newOwnerAddress, newOwnerRole);
    await tx.wait();
    return tx.hash;
  } catch (error: any) {
    console.error('Blockchain transfer error:', error);
    throw new Error(`Failed to transfer on blockchain: ${error.message}`);
  }
};

/**
 * Get complete provenance history from blockchain
 */
export const getProvenanceHistory = async (batchId: string): Promise<ProvenanceRecord[]> => {
  try {
    const contract = await getContract(false);
    const records = await contract.getProvenance(batchId);
    
    return records.map((record: any) => ({
      batchId: record.batchId,
      owner: record.owner,
      ownerRole: record.ownerRole,
      timestamp: Number(record.timestamp),
      dataHash: record.dataHash,
    }));
  } catch (error: any) {
    console.error('Failed to fetch provenance:', error);
    throw new Error(`Failed to fetch provenance: ${error.message}`);
  }
};

/**
 * Verify if batch exists on blockchain
 */
export const verifyBatchOnChain = async (
  batchId: string
): Promise<{ exists: boolean; owner: string; recordCount: number }> => {
  try {
    const contract = await getContract(false);
    const result = await contract.verifyBatch(batchId);
    
    return {
      exists: result.exists,
      owner: result.owner,
      recordCount: Number(result.recordCount),
    };
  } catch (error: any) {
    console.error('Verification error:', error);
    return { exists: false, owner: '', recordCount: 0 };
  }
};

/**
 * Generate SHA256 hash of batch data (for storing on blockchain)
 */
export const generateDataHash = async (data: {
  batchId: string;
  drugName: string;
  manufacturer: string;
  manufactureDate: string;
  expiryDate: string;
}): Promise<string> => {
  const dataString = JSON.stringify(data);
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(dataString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return '0x' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};
