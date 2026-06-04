// SPDX-License-Identifier: MIT
pragma solidity 0.8.22;

import {IBusinessPermissionExtender} from "./interfaces/IBusinessPermissionExtender.sol";

contract BusinessIdentifier {
    bytes32 public constant AUTHORISED_REPRESENTATIVE_ROLE = keccak256("AUTHORISED_REPRESENTATIVE");
    bytes32 public constant AUTHORISED_DELEGATE_ROLE = keccak256("AUTHORISED_DELEGATE");

    address public admin;
    string public companyName;
    string public incorporatedName;
    string public identifierType;
    string public identifier;
    string public businessAddress;
    bool public isBeneficialOwner;
    uint256 public batchLimit = 100;

    IBusinessPermissionExtender public permissionExtender;

    mapping(bytes32 => mapping(address => bool)) private _roles;
    address[] public smartContracts;

    error EmptyArray();
    error InvalidAddress(string field);
    error InvalidValue(string field);
    error BatchSizeExceeded(uint256 actualSize, uint256 maxSize);
    error UnauthorisedAccess(string reason);

    event RoleUpdated(address indexed account, bytes32 indexed role, bool isGranted);
    event SmartContractAdded(address indexed smartContract, address indexed by);
    event SmartContractRemoved(address indexed smartContract, address indexed by);

    modifier onlyAdmin() {
        if (msg.sender != admin) {
            revert UnauthorisedAccess("Only admin can call");
        }
        _;
    }

    modifier onlyAuthorisedRepresentative() {
        if (msg.sender != admin && !_roles[AUTHORISED_REPRESENTATIVE_ROLE][msg.sender]) {
            revert UnauthorisedAccess("Caller must be admin or authorised representative");
        }
        _;
    }

    modifier onlyAuthorisedDelegate() {
        if (
            msg.sender != admin && !_roles[AUTHORISED_REPRESENTATIVE_ROLE][msg.sender]
                && !_roles[AUTHORISED_DELEGATE_ROLE][msg.sender]
        ) {
            revert UnauthorisedAccess("Caller must be admin, representative, or delegate");
        }
        _;
    }

    modifier validBatch(address[] calldata accounts) {
        if (accounts.length == 0) {
            revert EmptyArray();
        }
        if (accounts.length > batchLimit) {
            revert BatchSizeExceeded(accounts.length, batchLimit);
        }
        _;
    }

    constructor(
        address initialAdmin,
        string memory initialCompanyName,
        string memory initialIncorporatedName,
        string memory initialIdentifierType,
        string memory initialIdentifier,
        string memory initialBusinessAddress,
        bool initialIsBeneficialOwner,
        address initialPermissionExtender
    ) {
        if (initialAdmin == address(0)) {
            revert InvalidAddress("initialAdmin");
        }
        if (initialPermissionExtender == address(0)) {
            revert InvalidAddress("initialPermissionExtender");
        }
        if (bytes(initialCompanyName).length == 0) {
            revert InvalidValue("initialCompanyName");
        }
        if (bytes(initialIncorporatedName).length == 0) {
            revert InvalidValue("initialIncorporatedName");
        }
        if (bytes(initialIdentifierType).length == 0) {
            revert InvalidValue("initialIdentifierType");
        }
        if (bytes(initialIdentifier).length == 0) {
            revert InvalidValue("initialIdentifier");
        }
        if (bytes(initialBusinessAddress).length == 0) {
            revert InvalidValue("initialBusinessAddress");
        }

        admin = initialAdmin;
        companyName = initialCompanyName;
        incorporatedName = initialIncorporatedName;
        identifierType = initialIdentifierType;
        identifier = initialIdentifier;
        businessAddress = initialBusinessAddress;
        isBeneficialOwner = initialIsBeneficialOwner;
        permissionExtender = IBusinessPermissionExtender(initialPermissionExtender);
    }

    function hasRole(bytes32 role, address account) external view returns (bool) {
        return _roles[role][account];
    }

    function setBatchLimit(uint256 newBatchLimit) external onlyAdmin {
        if (newBatchLimit == 0) {
            revert InvalidValue("newBatchLimit");
        }

        batchLimit = newBatchLimit;
    }

    function addAuthorisedRepresentative(
        address[] calldata accounts
    ) external onlyAuthorisedRepresentative validBatch(accounts) {
        _setRole(AUTHORISED_REPRESENTATIVE_ROLE, accounts, true);
    }

    function removeAuthorisedRepresentative(
        address[] calldata accounts
    ) external onlyAuthorisedRepresentative validBatch(accounts) {
        _setRole(AUTHORISED_REPRESENTATIVE_ROLE, accounts, false);
    }

    function addAuthorisedDelegate(
        address[] calldata accounts
    ) external onlyAuthorisedRepresentative validBatch(accounts) {
        _setRole(AUTHORISED_DELEGATE_ROLE, accounts, true);
    }

    function removeAuthorisedDelegate(
        address[] calldata accounts
    ) external onlyAuthorisedRepresentative validBatch(accounts) {
        _setRole(AUTHORISED_DELEGATE_ROLE, accounts, false);
    }

    function requestBusinessPermissionForUser(address account) external onlyAuthorisedDelegate {
        permissionExtender.requestBusinessPermissionForUser(account);
    }

    function removeBusinessPermissionForUser(address account) external onlyAuthorisedDelegate {
        permissionExtender.removeBusinessPermissionForUser(account);
    }

    function addSmartContract(address smartContract) external onlyAuthorisedRepresentative {
        if (smartContract == address(0)) {
            revert InvalidAddress("smartContract");
        }

        smartContracts.push(smartContract);
        emit SmartContractAdded(smartContract, msg.sender);
    }

    function removeSmartContract(uint256 index) external onlyAuthorisedRepresentative {
        if (index >= smartContracts.length) {
            revert InvalidValue("index");
        }

        address removedSmartContract = smartContracts[index];
        smartContracts[index] = smartContracts[smartContracts.length - 1];
        smartContracts.pop();

        emit SmartContractRemoved(removedSmartContract, msg.sender);
    }

    function _setRole(bytes32 role, address[] calldata accounts, bool isGranted) private {
        for (uint256 index = 0; index < accounts.length; index++) {
            if (accounts[index] == address(0)) {
                revert InvalidAddress("account");
            }

            _roles[role][accounts[index]] = isGranted;
            emit RoleUpdated(accounts[index], role, isGranted);
        }
    }
}
