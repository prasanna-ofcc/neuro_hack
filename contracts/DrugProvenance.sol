// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title DrugProvenance
 * @dev Track drug batch ownership and transfers on blockchain
 * Deployed on Polygon Mumbai testnet for hackathon demo
 */
contract DrugProvenance {
    struct ProvenanceRecord {
        string batchId;
        address owner;
        string ownerRole; // 'manufacturer', 'vendor', 'hospital', 'patient'
        uint256 timestamp;
        string dataHash; // SHA256 of off-chain drug details
    }

    // Mapping: batchId => array of provenance records
    mapping(string => ProvenanceRecord[]) public provenanceHistory;
    
    // Mapping: batchId => current owner address
    mapping(string => address) public currentOwner;
    
    // Mapping: batchId => exists
    mapping(string => bool) public batchExists;

    event BatchRegistered(
        string indexed batchId,
        address indexed owner,
        string ownerRole,
        string dataHash,
        uint256 timestamp
    );

    event BatchTransferred(
        string indexed batchId,
        address indexed from,
        address indexed to,
        string newOwnerRole,
        uint256 timestamp
    );

    /**
     * @dev Register a new drug batch (manufacturer only in real impl)
     * @param batchId Unique batch identifier
     * @param ownerRole Role of the registrant
     * @param dataHash SHA256 hash of drug details (manufacturer, expiry, etc.)
     */
    function registerBatch(
        string memory batchId,
        string memory ownerRole,
        string memory dataHash
    ) public {
        require(!batchExists[batchId], "Batch already registered");
        require(bytes(batchId).length > 0, "Batch ID cannot be empty");

        ProvenanceRecord memory record = ProvenanceRecord({
            batchId: batchId,
            owner: msg.sender,
            ownerRole: ownerRole,
            timestamp: block.timestamp,
            dataHash: dataHash
        });

        provenanceHistory[batchId].push(record);
        currentOwner[batchId] = msg.sender;
        batchExists[batchId] = true;

        emit BatchRegistered(batchId, msg.sender, ownerRole, dataHash, block.timestamp);
    }

    /**
     * @dev Transfer batch ownership (vendor -> hospital -> patient)
     * @param batchId Batch to transfer
     * @param newOwner Address of new owner
     * @param newOwnerRole Role of new owner
     */
    function transferBatch(
        string memory batchId,
        address newOwner,
        string memory newOwnerRole
    ) public {
        require(batchExists[batchId], "Batch does not exist");
        require(currentOwner[batchId] == msg.sender, "Not authorized");
        require(newOwner != address(0), "Invalid new owner");

        ProvenanceRecord memory record = ProvenanceRecord({
            batchId: batchId,
            owner: newOwner,
            ownerRole: newOwnerRole,
            timestamp: block.timestamp,
            dataHash: "" // No new hash on transfer
        });

        provenanceHistory[batchId].push(record);
        currentOwner[batchId] = newOwner;

        emit BatchTransferred(batchId, msg.sender, newOwner, newOwnerRole, block.timestamp);
    }

    /**
     * @dev Get complete provenance history for a batch
     * @param batchId Batch identifier
     * @return Array of all provenance records
     */
    function getProvenance(string memory batchId)
        public
        view
        returns (ProvenanceRecord[] memory)
    {
        require(batchExists[batchId], "Batch does not exist");
        return provenanceHistory[batchId];
    }

    /**
     * @dev Verify if batch is registered and return current owner
     * @param batchId Batch identifier
     */
    function verifyBatch(string memory batchId)
        public
        view
        returns (bool exists, address owner, uint256 recordCount)
    {
        exists = batchExists[batchId];
        owner = currentOwner[batchId];
        recordCount = provenanceHistory[batchId].length;
    }
}
