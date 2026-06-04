// SPDX-License-Identifier: MIT
pragma solidity 0.8.22;

import {BusinessIdentifier} from "./BusinessIdentifier.sol";

contract BusinessIdentifierFactory {
    address public owner;
    address public accreditedIssuer;
    address public permissionExtender;

    mapping(address => address) public businessContracts;

    error BusinessContractAlreadyDeployed(address businessWalletAddress);
    error InvalidAddress(string field);
    error InvalidValue(string field);
    error UnauthorisedAccess(string reason);

    event BusinessContractDeployed(address indexed businessContractAddress, address indexed businessWalletAddress);
    event BusinessWalletAddressUpdated(
        address indexed oldBusinessWalletAddress,
        address indexed newBusinessWalletAddress,
        address indexed businessContractAddress
    );
    event BusinessContractRemoved(address indexed businessWalletAddress, address indexed businessContractAddress);

    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert UnauthorisedAccess("Only owner can call");
        }
        _;
    }

    modifier onlyAccreditedIssuer() {
        if (msg.sender != accreditedIssuer) {
            revert UnauthorisedAccess("Only accredited issuer can call");
        }
        _;
    }

    constructor(address initialAccreditedIssuer, address initialPermissionExtender) {
        if (initialAccreditedIssuer == address(0)) {
            revert InvalidAddress("initialAccreditedIssuer");
        }
        if (initialPermissionExtender == address(0)) {
            revert InvalidAddress("initialPermissionExtender");
        }

        owner = msg.sender;
        accreditedIssuer = initialAccreditedIssuer;
        permissionExtender = initialPermissionExtender;
    }

    function setAccreditedIssuer(address newAccreditedIssuer) external onlyOwner {
        if (newAccreditedIssuer == address(0)) {
            revert InvalidAddress("newAccreditedIssuer");
        }

        accreditedIssuer = newAccreditedIssuer;
    }

    function setPermissionExtender(address newPermissionExtender) external onlyOwner {
        if (newPermissionExtender == address(0)) {
            revert InvalidAddress("newPermissionExtender");
        }

        permissionExtender = newPermissionExtender;
    }

    function deployContract(
        address businessWalletAddress,
        string calldata companyName,
        string calldata incorporatedName,
        string calldata identifierType,
        string calldata identifier,
        string calldata businessAddress,
        bool isBeneficialOwner
    ) external onlyAccreditedIssuer returns (address businessIdentifierAddress) {
        if (businessWalletAddress == address(0)) {
            revert InvalidAddress("businessWalletAddress");
        }
        if (businessContracts[businessWalletAddress] != address(0)) {
            revert BusinessContractAlreadyDeployed(businessWalletAddress);
        }
        if (bytes(companyName).length == 0) {
            revert InvalidValue("companyName");
        }
        if (bytes(incorporatedName).length == 0) {
            revert InvalidValue("incorporatedName");
        }
        if (bytes(identifierType).length == 0) {
            revert InvalidValue("identifierType");
        }
        if (bytes(identifier).length == 0) {
            revert InvalidValue("identifier");
        }
        if (bytes(businessAddress).length == 0) {
            revert InvalidValue("businessAddress");
        }

        BusinessIdentifier businessIdentifier = new BusinessIdentifier(
            accreditedIssuer,
            companyName,
            incorporatedName,
            identifierType,
            identifier,
            businessAddress,
            isBeneficialOwner,
            permissionExtender
        );

        businessIdentifierAddress = address(businessIdentifier);
        businessContracts[businessWalletAddress] = businessIdentifierAddress;

        emit BusinessContractDeployed(businessIdentifierAddress, businessWalletAddress);
    }

    function changeBusinessWalletAddress(
        address oldBusinessWalletAddress,
        address newBusinessWalletAddress
    ) external onlyAccreditedIssuer {
        if (newBusinessWalletAddress == address(0)) {
            revert InvalidAddress("newBusinessWalletAddress");
        }

        address businessContractAddress = businessContracts[oldBusinessWalletAddress];
        if (businessContractAddress == address(0)) {
            revert InvalidAddress("oldBusinessWalletAddress");
        }
        if (businessContracts[newBusinessWalletAddress] != address(0)) {
            revert BusinessContractAlreadyDeployed(newBusinessWalletAddress);
        }

        delete businessContracts[oldBusinessWalletAddress];
        businessContracts[newBusinessWalletAddress] = businessContractAddress;

        emit BusinessWalletAddressUpdated(oldBusinessWalletAddress, newBusinessWalletAddress, businessContractAddress);
    }

    function removeBusinessContract(address businessWalletAddress) external onlyAccreditedIssuer {
        address businessContractAddress = businessContracts[businessWalletAddress];
        if (businessContractAddress == address(0)) {
            revert InvalidAddress("businessWalletAddress");
        }

        delete businessContracts[businessWalletAddress];

        emit BusinessContractRemoved(businessWalletAddress, businessContractAddress);
    }
}
